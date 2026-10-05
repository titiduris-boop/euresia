-- Disposable local test only; reuse the real Core/League/Identity prerequisite harness.
\ir test-auth-public-identity-v1.sql
\ir ../supabase/migrations/20261005160000_friends_v1.sql
insert into auth.users select test_uuid(n) from generate_series(50,100) n;
update profiles set username='Player_'||right(id::text,3), display_name='PRIVATE' where id>=test_uuid(50);
update profiles set username='Alpha' where id=test_uuid(50);
update profiles set username='Bravo' where id=test_uuid(51);
update profiles set username='Charlie' where id=test_uuid(52);
update profiles set username='Literal___Name' where id=test_uuid(53);
update profiles set username=null where id=test_uuid(100);
-- Physical constraints remain the last defense even outside RPC.
do $$ begin
 begin insert into friend_requests(requester_id,addressee_id,status) values(test_uuid(50),test_uuid(50),'pending'); raise exception 'self accepted'; exception when check_violation then null; end;
 begin insert into friend_requests(requester_id,addressee_id,status) values(test_uuid(50),test_uuid(51),'bogus'); raise exception 'bad status accepted'; exception when check_violation then null; end;
 begin insert into friend_requests(requester_id,addressee_id,status,responded_at) values(test_uuid(50),test_uuid(51),'pending',now()); raise exception 'bad timestamp accepted'; exception when check_violation then null; end;
 begin insert into friendships values(test_uuid(51),test_uuid(50),now()); raise exception 'noncanonical friendship'; exception when check_violation then null; end;
 begin insert into friendships values(test_uuid(50),test_uuid(50),now()); raise exception 'self friendship'; exception when check_violation then null; end;
end $$;
select test_assert((select count(*)=0 from pg_policies where tablename in ('friend_requests','friendships')),'no browser policies');
select test_assert((select bool_and(relrowsecurity) from pg_class where oid in ('friend_requests'::regclass,'friendships'::regclass)),'RLS enabled');
-- Actual browser operations, on both empty and nonempty tables, must fail.
set role authenticated;
do $$ declare t text; begin
 foreach t in array array['friend_requests','friendships'] loop
  begin execute format('select * from public.%I',t); raise exception 'browser read allowed'; exception when insufficient_privilege then null; end;
  begin execute format('delete from public.%I',t); raise exception 'browser delete allowed'; exception when insufficient_privilege then null; end;
 end loop;
 begin insert into friend_requests(requester_id,addressee_id,status) values(test_uuid(50),test_uuid(51),'pending'); raise exception 'browser insert allowed'; exception when insufficient_privilege then null; end;
 begin update friend_requests set status='cancelled',responded_at=now(); raise exception 'browser update allowed'; exception when insufficient_privilege then null; end;
 begin insert into friendships(user_a_id,user_b_id) values(test_uuid(50),test_uuid(51)); raise exception 'browser friendship insert allowed'; exception when insufficient_privilege then null; end;
 begin update friendships set created_at=now(); raise exception 'browser friendship update allowed'; exception when insufficient_privilege then null; end;
 begin perform send_friend_request_v1(test_uuid(50),'Bravo'); raise exception 'browser RPC allowed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ declare r record; principal text; privilege text; t text; begin
 foreach principal in array array['anon','authenticated'] loop
  foreach t in array array['friend_requests','friendships'] loop
   foreach privilege in array array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] loop
    perform test_assert(not has_table_privilege(principal,t,privilege),principal||' table privilege '||t||' '||privilege);
   end loop;
  end loop;
  for r in select oid,proname from pg_proc where pronamespace='public'::regnamespace and proname in
   ('send_friend_request_v1','accept_friend_request_v1','decline_friend_request_v1','cancel_friend_request_v1','remove_friend_v1','search_friend_candidates_v1','get_friends_overview_v1','lock_friend_pair_v1') loop
   perform test_assert(not has_function_privilege(principal,r.oid,'execute'),principal||' RPC '||r.proname);
   if r.proname<>'lock_friend_pair_v1' then perform test_assert(has_function_privilege('service_role',r.oid,'execute'),'service RPC '||r.proname); end if;
  end loop;
 end loop;
end $$;
-- Check every signature, ACL entry (including PUBLIC), definer flag and path.
do $$ declare r record; function_name text; begin
 foreach function_name in array array['send_friend_request_v1','accept_friend_request_v1','decline_friend_request_v1','cancel_friend_request_v1','remove_friend_v1','search_friend_candidates_v1','get_friends_overview_v1','lock_friend_pair_v1'] loop
  perform test_assert((select count(*)=1 from pg_proc where pronamespace='public'::regnamespace and proname=function_name),'no overload: '||function_name);
  select * into r from pg_proc where pronamespace='public'::regnamespace and proname=function_name;
  perform test_assert(r.prosecdef,'security definer: '||function_name);
  perform test_assert('search_path=""'=any(r.proconfig),'empty safe path: '||function_name);
  perform test_assert(not exists(select 1 from aclexplode(r.proacl) a where a.privilege_type='EXECUTE'
    and a.grantee<>r.proowner and a.grantee<>('service_role'::regrole)::oid),'owner/service-only ACL: '||function_name);
  if function_name='lock_friend_pair_v1' then
   perform test_assert(not has_function_privilege('service_role',r.oid,'execute'),'lock helper owner-only');
  end if;
 end loop;
 for r in select * from pg_class where oid in ('public.friend_requests'::regclass,'public.friendships'::regclass) loop
  perform test_assert(not exists(select 1 from aclexplode(r.relacl) a where a.grantee<>r.relowner
    and (a.grantee<>('service_role'::regrole)::oid or a.privilege_type<>'SELECT')),'table ACL owner or service SELECT only');
 end loop;
end $$;
-- UUID order is PostgreSQL UUID order, even with differently cased string inputs.
do $$ declare a uuid:='F0000000-0000-0000-0000-000000000001'; b uuid:='0fffffff-0000-0000-0000-000000000002'; rid uuid; begin
 insert into auth.users values(a),(b);
 update profiles set username='MixedUUID_A' where id=a;
 update profiles set username='MixedUUID_B' where id=b;
 perform test_assert(send_friend_request_v1(a,'MixedUUID_B')='sent','mixed UUID send');
 perform test_assert(send_friend_request_v1(b,'mixeduuid_a')='incoming_pending','mixed UUID reverse');
 select id into rid from friend_requests where requester_id=a and addressee_id=b;
 perform test_assert(accept_friend_request_v1(b,rid)='accepted','mixed UUID accept');
 perform test_assert((select count(*)=1 from friendships where user_a_id=b and user_b_id=a),'mixed UUID canonical order');
 delete from auth.users where id in(a,b);
end $$;
