-- Draft / publish / tenant-isolation assertions. Every fixture is rolled back.
begin;
create temporary table theme_context (rid uuid, other_id uuid, slug text, other_slug text, setup jsonb);
create temporary table theme_results (test text);
grant all on theme_context, theme_results to authenticated, anon, service_role;
set local role service_role;
do $$
declare profile jsonb; rid uuid; other_id uuid; slug text := 'theme-check-' || gen_random_uuid();
begin
  profile := jsonb_build_object('requestId',gen_random_uuid(),'name','Theme check','slug',slug,'city','Test','address','Test','phone','','whatsapp','','category','Restaurant','cuisine','','tableLimit',2,'owner','Test manager','email','harshil4943@gmail.com','monthlyBill',0,'dueDate','2026-12-21','status','active');
  rid := public.operator_save_restaurant(null,profile);
  other_id := public.operator_save_restaurant(null,profile || jsonb_build_object('requestId',gen_random_uuid(),'slug',slug || '-other','email','theme-check@example.com'));
  perform public.operator_assign_restaurant_admin(rid,'harshil4943@gmail.com','390677c1-211f-47ff-b98e-226e5ff478bf','accepted',0);
  insert into theme_context values(rid,other_id,slug,slug || '-other','{"restaurant":{"name":"Theme check","openingHours":{},"theme":{"accent":"#25634C"}},"tables":[],"menuItems":[],"menuCategories":[],"services":[]}'::jsonb);
end $$;
reset role;
select set_config('request.jwt.claims','{"sub":"390677c1-211f-47ff-b98e-226e5ff478bf","role":"authenticated"}',true);
set local role authenticated;
do $$
declare c record;
begin
  select * into c from theme_context;
  insert into public.restaurant_drafts(restaurant_id,draft) values(c.rid,c.setup) on conflict(restaurant_id) do update set draft=excluded.draft;
  if (select theme->>'accent' from public.restaurants where id=c.rid) <> '#8C5138' then raise exception 'Draft leaked to live theme'; end if;
  if (select draft#>>'{restaurant,theme,accent}' from public.restaurant_drafts where restaurant_id=c.rid) <> '#25634C' then raise exception 'Draft theme missing'; end if;
  insert into theme_results values ('Draft saves the chosen color without changing the published theme');
  perform public.publish_restaurant_setup(c.slug,c.setup);
  if (select theme->>'accent' from public.restaurants where id=c.rid) <> '#25634C' then raise exception 'Published theme missing'; end if;
  insert into theme_results values ('Publishing saves the restaurant theme atomically with its content');
  perform public.publish_restaurant_setup(c.slug,c.setup #- '{restaurant,theme}');
  if (select theme->>'accent' from public.restaurants where id=c.rid) <> '#25634C' then raise exception 'Old client erased theme'; end if;
  insert into theme_results values ('An older client that omits theme preserves the published color');
  begin
    perform public.publish_restaurant_setup(c.slug,jsonb_set(c.setup,'{restaurant,theme}','{"accent":"red"}'));
    raise exception 'Invalid color accepted';
  exception when check_violation then null; end;
  begin
    perform public.publish_restaurant_setup(c.slug,jsonb_set(c.setup,'{restaurant,theme}','{"accent":"#123456","css":"bad"}'));
    raise exception 'Unexpected CSS accepted';
  exception when check_violation then null; end;
  if (select theme->>'accent' from public.restaurants where id=c.rid) <> '#25634C' then raise exception 'Invalid publish changed theme'; end if;
  insert into theme_results values ('Invalid colors and extra theme properties are rejected without changing live data');
  begin
    perform public.publish_restaurant_setup(c.other_slug,c.setup);
    raise exception 'Manager changed another restaurant';
  exception when insufficient_privilege then null; end;
  insert into theme_results values ('Managers cannot publish a theme for an unassigned restaurant');
end $$;
reset role;
select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$
declare c record;
begin
  select * into c from theme_context;
  if (select theme->>'accent' from public.restaurants where id=c.rid) is distinct from '#25634C' then raise exception 'Guest cannot read published theme'; end if;
  begin
    if exists(select 1 from public.restaurant_drafts where restaurant_id=c.rid) then raise exception 'Guest read private draft'; end if;
  exception when insufficient_privilege then null; end;
  insert into theme_results values ('Guests can read the published theme but cannot read private drafts');
end $$;
reset role;
do $$
begin
  if (select r.theme->>'accent' from public.restaurants r join theme_context c on r.id=c.other_id) <> '#8C5138' then raise exception 'Another restaurant changed'; end if;
end $$;
select * from theme_results;
rollback;
