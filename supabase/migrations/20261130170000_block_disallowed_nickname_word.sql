create or replace function public.nemo_nickname_blocked(value text)
returns boolean language sql immutable strict set search_path = '' as $$
 select pg_catalog.strpos(pg_catalog.regexp_replace(pg_catalog.translate(normalize(value,NFKC),U&'\200B\200C\200D\2060\FEFF',''),'[[:space:][:punct:]]','','g'),'해성')>0;
$$;
create or replace function public.nemo_guard_nickname()
returns trigger language plpgsql set search_path = '' as $$
begin
 if public.nemo_nickname_blocked(new.nickname) then
  raise exception using errcode='23514',message='닉네임에 사용할 수 없는 단어가 포함되어 있어요.';
 end if;
 return new;
end;
$$;
create trigger nemo_forest_runs_nickname_guard
before insert or update of nickname on public.nemo_forest_runs
for each row execute function public.nemo_guard_nickname();
