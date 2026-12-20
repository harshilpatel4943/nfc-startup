
-- Integration assertions run inside one transaction. No fixtures survive.
begin;
create temporary table integration_results (test text);
grant all on integration_results to authenticated, anon, service_role;
create temporary table integration_context (rid uuid, slug text, setup jsonb, token text);
grant all on integration_context to authenticated,anon,service_role;

select set_config('request.jwt.claims','{"role":"service_role"}',true);
set local role service_role;
do $$
declare rid uuid; rid2 uuid; pid uuid; pid2 uuid;
profile jsonb := jsonb_build_object('requestId',gen_random_uuid(),'name','Integration fixture','slug','integration-'||gen_random_uuid(),
'city','Test City','address','Test address','phone','','whatsapp','','category','Restaurant','cuisine','','tableLimit',2,
'owner','Test manager','email','harshil4943@gmail.com','monthlyBill',2999,'dueDate','2026-12-20','status','active');
setup jsonb := '{"restaurant":{"name":"Integration fixture","address":"Test address","city":"Test City","openingHours":{}},"tables":[{"number":1,"isActive":true},{"number":2,"isActive":true}],"menuCategories":[{"id":"test","name":"Test category"}],"menuItems":[{"id":"test-dish","name":"Test dish","category":"test","price":125,"isAvailable":true}],"services":[{"id":"staff","isEnabled":true}]}'::jsonb;
payment jsonb := jsonb_build_object('requestId',gen_random_uuid(),'amount',2999,'paidDate','2026-12-20','paymentMethod','Cash','paymentReference','Integration rollback');
begin
 rid := public.operator_save_restaurant(null,profile);
 rid2 := public.operator_save_restaurant(null,profile);
 if rid<>rid2 or (select count(*) from public.restaurant_accounts where restaurant_id=rid)<>1 then raise exception 'create retry duplicated restaurant'; end if;
 if exists(select 1 from public.restaurant_tables where restaurant_id=rid) or (select is_published from public.restaurants where id=rid) then raise exception 'new restaurant was seeded/published'; end if;
 insert into integration_results values ('Create retries return one unpublished restaurant with no demo tables');
 perform public.operator_assign_restaurant_admin(rid,'harshil4943@gmail.com','390677c1-211f-47ff-b98e-226e5ff478bf','accepted',0);
 insert into integration_context values(rid,profile->>'slug',setup,null);
 update public.restaurant_accounts set billing_cycle='Quarterly' where restaurant_id=rid;
 pid := public.operator_record_payment(rid,payment,null);
 pid2 := public.operator_record_payment(rid,payment,null);
 if pid<>pid2 or (select count(*) from public.restaurant_payments where restaurant_id=rid)<>1 then raise exception 'payment duplicated'; end if;
 if (select due_date from public.restaurant_accounts where restaurant_id=rid)<>'2027-03-20'::date then raise exception 'billing interval incorrect'; end if;
 insert into integration_results values ('Payment retries create one receipt and respect the quarterly schedule');
end $$;

reset role;
select set_config('request.jwt.claims','{"sub":"390677c1-211f-47ff-b98e-226e5ff478bf","role":"authenticated"}',true);
set local role authenticated;
do $$
declare c record;
begin
 select * into c from integration_context;
 perform public.publish_restaurant_setup(c.slug,c.setup);
 if (select count(*) from public.menu_items where restaurant_id=c.rid)<>1 then raise exception 'menu publish failed'; end if;
 if (select count(*) from public.restaurant_tables where restaurant_id=c.rid)<>2 then raise exception 'table publish failed'; end if;
 update integration_context set token=(select access_token from public.restaurant_tables where restaurant_id=c.rid and table_number=1);
 insert into integration_results values ('Assigned manager publishes menu and secure table links');
 begin
  perform public.publish_restaurant_setup(c.slug,jsonb_set(c.setup,'{tables}','[{"number":3,"isActive":true}]'));
  raise exception 'quota publish was allowed';
 exception when check_violation then null;
 end;
 if (select count(*) from public.restaurant_tables where restaurant_id=c.rid)<>2 then raise exception 'failed publication changed live data'; end if;
 insert into integration_results values ('Publishing above the allowance fails without changing live data');
 if exists(select 1 from public.restaurant_accounts where restaurant_id=c.rid) then raise exception 'manager read billing account'; end if;
 begin
  perform public.operator_revoke_restaurant_admin(c.rid); raise exception 'manager called operator write';
 exception when insufficient_privilege then null;
 end;
 insert into integration_results values ('Manager cannot read billing or execute operator writes');
end $$;
reset role;

select set_config('request.jwt.claims','{"role":"anon"}',true);
set local role anon;
do $$
declare c record;
begin
 select * into c from integration_context;
 if (select count(*) from public.menu_items where restaurant_id=c.rid)<>1 then raise exception 'published menu invisible'; end if;
 if not public.public_table_status(c.slug,1) then raise exception 'public table unavailable'; end if;
 perform public.submit_guest_request(c.slug,1,c.token,'Integration request');
 perform public.submit_guest_feedback(c.slug,1,c.token,'{"overall":"😊","foodRating":5,"ambienceRating":5,"serviceRating":5,"visitAgain":"YES","message":"Integration rollback"}');
 begin
  perform public.submit_guest_feedback(c.slug,1,'invalid','{}'); raise exception 'invalid feedback accepted';
 exception when insufficient_privilege then null;
 end;
 begin
  perform access_token from public.restaurant_tables where restaurant_id=c.rid; raise exception 'anon read table token';
 exception when insufficient_privilege then null;
 end;
 insert into integration_results values ('Guest sees published menu and submits request/feedback only with the table token');
end $$;
reset role;

select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare c record;
begin
 select * into c from integration_context;
 if exists(select 1 from public.restaurant_tables where restaurant_id=c.rid) then raise exception 'other user read table tokens'; end if;
 if exists(select 1 from public.guest_requests where restaurant_id=c.rid) or exists(select 1 from public.guest_feedback where restaurant_id=c.rid) then raise exception 'other user read inbox'; end if;
 begin
  perform public.publish_restaurant_setup(c.slug,c.setup); raise exception 'other user published';
 exception when insufficient_privilege then null;
 end;
 insert into integration_results values ('Unassigned authenticated user cannot read secure links/inbox or publish');
end $$;
reset role;

select set_config('request.jwt.claims','{"sub":"390677c1-211f-47ff-b98e-226e5ff478bf","role":"authenticated"}',true);
set local role authenticated;
do $$
declare c record;
begin
 select * into c from integration_context;
 if (select count(*) from public.guest_requests where restaurant_id=c.rid)<>1 or (select count(*) from public.guest_feedback where restaurant_id=c.rid)<>1 then raise exception 'manager inbox mismatch'; end if;
 update public.guest_feedback set status='Reviewed' where restaurant_id=c.rid;
 delete from public.guest_requests where restaurant_id=c.rid;
 if exists(select 1 from public.guest_requests where restaurant_id=c.rid) then raise exception 'acknowledge failed'; end if;
 insert into integration_results values ('Assigned manager receives feedback, reviews it, and acknowledges guest requests');
end $$;
reset role;

select set_config('request.jwt.claims','{"role":"service_role"}',true);
do $$
declare c record;
begin
 select * into c from integration_context;
 update public.restaurants set account_status='suspended' where id=c.rid;
 if public.public_table_status(c.slug,1) then raise exception 'paused restaurant exposed table'; end if;
 begin
  perform public.submit_guest_request(c.slug,1,c.token,'Integration paused'); raise exception 'paused request accepted';
 exception when no_data_found then null;
 end;
 insert into integration_results values ('Suspended restaurant blocks table availability and guest requests');
 update public.restaurants set account_status='active' where id=c.rid;
 perform public.operator_revoke_restaurant_admin(c.rid);
 begin
  perform public.operator_assign_restaurant_admin(c.rid,'harshil4943@gmail.com','390677c1-211f-47ff-b98e-226e5ff478bf','accepted',0);
  raise exception 'stale invitation restored revoked access';
 exception when raise_exception then
  if sqlerrm='stale invitation restored revoked access' then raise; end if;
 end;
 if exists(select 1 from public.restaurant_admins where restaurant_id=c.rid) then raise exception 'revoked membership remains'; end if;
 insert into integration_results values ('Revocation removes access and rejects a stale invitation completion');
end $$;
select jsonb_agg(test) as passed_checks from integration_results;
rollback;
