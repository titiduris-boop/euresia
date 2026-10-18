import "server-only";
import {createClient} from "@/lib/supabase/server";
import {createAdminClient} from "@/lib/supabase/admin";
import {redirect} from "next/navigation";
export async function getAdminActorV1(){
  const client=await createClient();
  const {data:{user},error}=await client.auth.getUser();
  if(error||!user)return null;
  const {data:member,error:lookup}=await createAdminClient().from("admin_members_v1")
    .select("role").eq("user_id",user.id).maybeSingle();
  if(lookup||!member)return null;
  return {id:user.id,role:member.role as "owner"|"admin"};
}
export async function requireAdminV1(){
  const actor=await getAdminActorV1();
  if(!actor)redirect("/jeu");
  return actor;
}
