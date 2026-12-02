-- Los registros guardados como "iPhone/iPad" son iPhones (los iPad nuevos se identificaban como Mac)
update public.push_subscriptions set device = replace(device, 'iPhone/iPad', 'iPhone') where device like 'iPhone/iPad%';
