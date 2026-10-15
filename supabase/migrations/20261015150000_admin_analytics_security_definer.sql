-- RPC is exclusively executable by service_role; definer privileges are needed
-- to aggregate protected daily challenge and auth tables.
alter function public.admin_analytics_v1() security definer;
revoke all on function public.admin_analytics_v1() from public,anon,authenticated;
grant execute on function public.admin_analytics_v1() to service_role;
