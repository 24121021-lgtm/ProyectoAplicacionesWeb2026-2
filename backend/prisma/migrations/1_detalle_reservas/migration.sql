-- Actualización de la estructura de tres tablas. No inventa datos históricos.
BEGIN;
SET LOCAL lock_timeout = '8s';
ALTER TABLE public.reservas
  ADD COLUMN tipo_reserva varchar(10),
  ADD COLUMN consumo_estimado numeric(10,2),
  ADD COLUMN motivo_rechazo varchar(300),
  ADD CONSTRAINT reserva_tipo_valido CHECK (
    tipo_reserva IS NULL OR tipo_reserva = 'MESA'
    OR (tipo_reserva = 'PAREJA' AND cantidad_personas = 2)
  ),
  ADD CONSTRAINT reserva_consumo_valido CHECK (consumo_estimado BETWEEN 1 AND 99999999.99),
  ADD CONSTRAINT reserva_motivo_valido CHECK (
    motivo_rechazo IS NULL OR (estado = 'Cancelada' AND btrim(motivo_rechazo) <> '')
  );
CREATE INDEX reservas_fecha_registro_idx ON public.reservas(fecha_registro);
COMMIT;
