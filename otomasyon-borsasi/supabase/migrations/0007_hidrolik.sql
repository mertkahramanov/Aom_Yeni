-- 0007: "Hidrolik" kategorisi ve şu an başka kategoride duran iki hidrolik ilan
begin;
insert into categories (name, slug, sort) values ('Hidrolik', 'hidrolik', 18) on conflict (name) do nothing;
update listings set category_id = (select id from categories where slug = 'hidrolik')
where seller_id = (select id from sellers where slug = 'aom') and title ilike '%hidrolik%';
commit;
