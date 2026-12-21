-- Solo lectura. Ejecutar después de la actualización.
SELECT current_database() AS base, current_schema() AS esquema;
SELECT categoria, count(*) AS productos FROM public.productos GROUP BY categoria ORDER BY categoria;
SELECT id_reserva, fecha, hora, estado, id_usuario, tipo_reserva, consumo_estimado,
       motivo_rechazo IS NOT NULL AS tiene_motivo
FROM public.reservas ORDER BY id_reserva DESC LIMIT 10;
SELECT conrelid::regclass AS tabla, conname, pg_get_constraintdef(oid) AS regla
FROM pg_constraint
WHERE conrelid IN ('public.productos'::regclass,'public.reservas'::regclass,'public.usuarios'::regclass)
ORDER BY tabla, conname;
