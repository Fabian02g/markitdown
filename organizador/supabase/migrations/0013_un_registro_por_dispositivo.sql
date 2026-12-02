-- Un solo registro de notificaciones por tipo de dispositivo y cuenta.
-- Si la app se reinstala, el iPhone recibe un enlace nuevo pero el viejo sigue vivo: antes llegaban avisos duplicados.
create or replace function public.register_push(p_endpoint text, p_p256dh text, p_auth text, p_device text)
 returns void language plpgsql security definer set search_path to 'public' as $function$
declare dev text := left(coalesce(p_device, ''), 80);
begin
  if auth.uid() is null then raise exception 'Sin sesión'; end if;
  if p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then raise exception 'Dispositivo inválido'; end if;
  delete from push_subscriptions where endpoint = p_endpoint and user_id <> auth.uid();
  -- el mismo tipo de dispositivo de esta cuenta con otro enlace: es el registro viejo, se reemplaza
  if dev <> '' then delete from push_subscriptions where user_id = auth.uid() and device = dev and endpoint <> p_endpoint; end if;
  insert into push_subscriptions(user_id, endpoint, p256dh, auth, device)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, dev)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, device = excluded.device;
end $function$;
revoke all on function public.register_push(text, text, text, text) from public, anon;
grant execute on function public.register_push(text, text, text, text) to authenticated;

-- limpiar duplicados existentes: se queda el más reciente de cada tipo de dispositivo
delete from public.push_subscriptions p using public.push_subscriptions q
where p.user_id = q.user_id and p.device = q.device and p.device <> '' and p.created_at < q.created_at;
