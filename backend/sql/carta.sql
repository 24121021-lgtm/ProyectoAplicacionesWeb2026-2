-- Carta Salvaje | PostgreSQL | Ejecutar todo en pgAdmin con F5.
-- Solo se agregan platos con precio. No se modifican los existentes.
-- Los cuatro NULL finales pueden sustituirse por importes en soles y volver a ejecutar.
-- Dos nombres amazónicos tapados en la foto quedaron fuera.
-- Por reflejos se usaron precios del proyecto para canastas con lomo al jugo,
-- saltado de cecina, ronda amazónica, saltado de pollo y filete Salvaje.
DO $carta$
DECLARE
    plato record;
    ultimo_id bigint;
    automatico boolean;
    agregados integer := 0;
    existentes integer := 0;
    pendientes integer := 0;
BEGIN
    -- Evita que dos cargas simultáneas calculen el mismo identificador.
    SET LOCAL lock_timeout = '8s';
    LOCK TABLE public.productos IN SHARE ROW EXCLUSIVE MODE;
    SELECT is_identity = 'YES' OR column_default IS NOT NULL
      INTO STRICT automatico
      FROM information_schema.columns
     WHERE table_schema='public' AND table_name='productos' AND column_name='id_producto';

    SELECT greatest(coalesce(max(id_producto),0),0) INTO ultimo_id FROM public.productos;

    FOR plato IN
        SELECT * FROM (VALUES
    ('Alitas (10 unidades)', 'Incluye una salsa a elección: BBQ, acevichado, búfalo, anticuchera, Salvaje o maracuyá.', 'Alitas', 35),
    ('Alitas (6 unidades)', 'Incluye una salsa a elección: BBQ, acevichado, búfalo, anticuchera, Salvaje o maracuyá.', 'Alitas', 25),
    ('Anticucho de corazón', 'Dos palitos de corazón, papas fritas, queso, choclo y ensalada.', 'Brochetas', 29),
    ('Brocheta de lomo', 'Dos palitos con trozos de lomo fino, papa frita, queso, choclo y ensalada.', 'Brochetas', 37),
    ('Brocheta de pollo', 'Dos palitos de pechuga de pollo, papa frita, queso, choclo y ensalada.', 'Brochetas', 28),
    ('Brocheta especial', 'Cuatro brochetas a escoger, mollejitas, papas fritas y salsas al gusto.', 'Brochetas', 59),
    ('Brocheta mixta', 'Lomo fino, pollo y anticucho de corazón con guarniciones.', 'Brochetas', 45),
    ('Champiñones a la parrilla', 'Champiñones, papa frita y ensalada.', 'Brochetas', 28),
    ('Mollejas a la parrilla', 'Papa dorada, queso y ensalada.', 'Brochetas', 23),
    ('Asado de tira 300 g', 'Corte con hueso y vetas de grasa que aportan sabor intenso; ideal para una cocción lenta a la parrilla.', 'Carnes', 35),
    ('Bife brasilero 300 g', 'Corte de res de sabor marcado y buena jugosidad, perfecto para disfrutar el sabor de la parrilla.', 'Carnes', 48),
    ('Churrasco 300 g', 'Corte sabroso y jugoso, sellado a las brasas para lograr un exterior dorado y un interior tierno.', 'Carnes', 35),
    ('Dúo parrillero', 'Combinación de 200 g de bife y 200 g de picaña para disfrutar dos cortes diferentes.', 'Carnes', 90),
    ('Lomo fino 300 g', 'Corte magro, delicado y muy tierno, de textura fina y sabor suave.', 'Carnes', 48),
    ('Picaña brasilera 300 g', 'Corte con una característica capa de grasa que se dora en la parrilla y realza su sabor.', 'Carnes', 65),
    ('Tomahawk 500 g', 'Corte grueso con hueso largo, ideal para la parrilla y para quienes disfrutan una presentación especial.', 'Carnes', 68),
    ('Trío parrillero', 'Combinación de 200 g de bife, 200 g de picaña y 200 g de lomo fino.', 'Carnes', 120),
    ('Caja china', NULL, 'Cerdo', 35),
    ('Chuleta a la parrilla 300 g', 'Chuleta de cerdo dorada a las brasas. Se recomienda cocinarla completamente hasta alcanzar una temperatura interna segura.', 'Cerdo', 35),
    ('Costillas ahumadas BBQ', 'Costillas de cerdo con sabor ahumado y salsa BBQ, cocinadas hasta quedar tiernas.', 'Cerdo', 43),
    ('Ensalada César', 'Lechuga, tomates, queso parmesano, crutones, huevo duro y pechuga de pollo.', 'Ensaladas', 27),
    ('Ensalada Salvaje', 'Lechuga, tomate, palta, queso, palmito, cecina y jamón.', 'Ensaladas', 29),
    ('Ensalada de casa', 'Lechuga, tomate, cebolla blanca, brócoli, palta, queso edam y pechuga a la plancha.', 'Ensaladas', 29),
    ('Ensalada especial', 'Lechuga, tomate, zanahoria cocida, brócoli, champiñones, aceituna, palta y huevo duro.', 'Ensaladas', 19),
    ('Ensalada fresca', 'Lechuga orgánica, tomate, pepino, brócoli, zanahoria, palta y rabanito.', 'Ensaladas', 15),
    ('Arroz', NULL, 'Guarniciones', 7),
    ('Papa dorada', NULL, 'Guarniciones', 10),
    ('Papas fritas', NULL, 'Guarniciones', 10),
    ('Patacones', NULL, 'Guarniciones', 10),
    ('Tacacho', NULL, 'Guarniciones', 10),
    ('Yucas fritas', NULL, 'Guarniciones', 10),
    ('Chaufa de pollo', NULL, 'Nuestra cocina', 24),
    ('Chaufa especial', NULL, 'Nuestra cocina', 33),
    ('Lomo saltado', NULL, 'Nuestra cocina', 35),
    ('Lomo saltado a lo pobre', NULL, 'Nuestra cocina', 38),
    ('Saltado de pollo', NULL, 'Nuestra cocina', 29),
    ('Tallarín saltado lomo fino', NULL, 'Nuestra cocina', 37),
    ('Tallarín saltado pollo', NULL, 'Nuestra cocina', 32),
    ('Parrilla Salvaje', 'Bife brasilera, picaña, lomo fino, pollo, chuleta, anticuchos, chorizo, molleja.', 'Parrillas', 300),
    ('Parrilla familiar', 'Bife brasilera, picaña, lomo fino, filetes de pollo, chuleta, anticuchos, chorizos.', 'Parrillas', 220),
    ('Parrilla mediana', 'Bife brasilera, filete de pollo, chuleta de cerdo, anticuchos, chorizos.', 'Parrillas', 140),
    ('Parrilla personal', 'Bife brasilera, filete de pollo, anticucho, toscana y vaso de refresco.', 'Parrillas', 60),
    ('Fetuccini con bife a la parrilla', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 49),
    ('Fetuccini con chuleta de cerdo', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 35),
    ('Fetuccini con churrasco a la parrilla', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 39),
    ('Fetuccini con corazón de res', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 34),
    ('Fetuccini con lomo al jugo', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 49),
    ('Fetuccini con lomo fino', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 54),
    ('Fetuccini con pechuga a la parrilla', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 32),
    ('Fetuccini con picaña', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 65),
    ('Spaghetti con bife a la parrilla', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 49),
    ('Spaghetti con chuleta de cerdo', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 35),
    ('Spaghetti con churrasco a la parrilla', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 39),
    ('Spaghetti con corazón de res', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 34),
    ('Spaghetti con lomo al jugo', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 49),
    ('Spaghetti con lomo fino', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 54),
    ('Spaghetti con pechuga a la parrilla', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 32),
    ('Spaghetti con picaña', 'Al pesto, a lo Alfredo o a la huancaína.', 'Pastas', 65),
    ('Filete Salvaje', 'Filete de pechuga, queso, tocino, champiñones y jamón.', 'Pechugas', 34),
    ('Filete a lo pobre', 'Filete de pechuga, papas fritas, arroz, plátano y huevo frito.', 'Pechugas', 29),
    ('Filete de pechuga', 'Papas fritas y ensalada.', 'Pechugas', 24),
    ('Filete light', 'Filete de pechuga con ensalada especial.', 'Pechugas', 27),
    ('Filete parrillero', 'Filete de pechuga, mollejitas, chorizo, papas fritas y ensalada.', 'Pechugas', 32),
    ('Canastas amazónicas', 'Cuatro patacones rellenos de cecina y calabresa con salsa de cocona.', 'Piqueos', 17),
    ('Canastas con lomo al jugo', 'Cuatro patacones con lomito al jugo y salsa de cocona.', 'Piqueos', 19),
    ('Chicharrón de pollo', 'Filete de pechuga en trozos, rebozado y acompañado de papas fritas.', 'Piqueos', 26),
    ('Salchipapa clásica', 'Salchicha frankfurter en trozos acompañada con papas fritas.', 'Piqueos', 19),
    ('Salchipapa especial', 'Salchicha frankfurter, papas fritas y dos huevos.', 'Piqueos', 26),
    ('Salchipapa regional', 'Salchicha, cecina, papas fritas, huevo y plátano maduro.', 'Piqueos', 29),
    ('Tequeños clásicos (10 unidades)', 'Rellenos de queso y jamón con salsa de guacamole.', 'Piqueos', 18),
    ('Tequeños regionales (10 unidades)', 'Rellenos de cecina y calabresa con guacamole.', 'Piqueos', 20),
    ('Chaufa amazónico', NULL, 'Platos amazónicos Salvaje', 34),
    ('Paco frito', NULL, 'Platos amazónicos Salvaje', 35),
    ('Pollo canga', NULL, 'Platos amazónicos Salvaje', 26),
    ('Ronda amazónica', 'Cecina, chancho, chaufa amazónico, tacacho y chorizo regional.', 'Platos amazónicos Salvaje', 50),
    ('Saltado de cecina', NULL, 'Platos amazónicos Salvaje', 35),
    ('Tacacho con cecina', NULL, 'Platos amazónicos Salvaje', 25),
    ('Tacacho con cecina + chorizo', NULL, 'Platos amazónicos Salvaje', 29),
    ('Toscana parrillero', NULL, 'Platos amazónicos Salvaje', 25),
    ('Filet mignon en salsa de champiñones', NULL, 'Recomendación de la casa', 53),
    ('Pechuga Salvaje regional', NULL, 'Recomendación de la casa', 39),
    ('Pechuga en salsa de champiñones', NULL, 'Recomendación de la casa', 33),
    ('Sopa a la minuta', NULL, 'Sopas', 19),
    ('Sopa criolla', NULL, 'Sopas', 20),
    ('Sopa de dieta', NULL, 'Sopas', 18),
    ('Tacu tacu con lomo saltado', NULL, 'Tacu-tacu', 45),
    ('Arroz con pato', NULL, 'Nuestra cocina', NULL),
    ('Chorizo parrillero', NULL, 'Piqueos', NULL),
    ('Tacu tacu a lo pobre', NULL, 'Tacu-tacu', NULL),
    ('Tacu tacu con pollo saltado', NULL, 'Tacu-tacu', NULL)
        ) AS carta(nombre, descripcion, categoria, precio)
    LOOP
        IF EXISTS (
            SELECT 1 FROM public.productos p
            WHERE lower(trim(p.nombre)) = lower(trim(plato.nombre))
              AND lower(trim(p.categoria)) = lower(trim(plato.categoria))
        ) THEN
            existentes := existentes + 1;
        ELSIF plato.precio IS NULL THEN
            pendientes := pendientes + 1;
            RAISE NOTICE 'Falta precio para %', plato.nombre;
        ELSE
            IF automatico THEN
                INSERT INTO public.productos (nombre, descripcion, categoria, precio, imagen_url, disponible)
                VALUES (plato.nombre, plato.descripcion, plato.categoria, plato.precio, NULL, true);
            ELSE
                ultimo_id := ultimo_id + 1;
                INSERT INTO public.productos (id_producto, nombre, descripcion, categoria, precio, imagen_url, disponible)
                VALUES (ultimo_id, plato.nombre, plato.descripcion, plato.categoria, plato.precio, NULL, true);
            END IF;
            agregados := agregados + 1;
        END IF;
    END LOOP;
    RAISE NOTICE 'Agregados % | Ya existentes % | Sin precio %', agregados, existentes, pendientes;
END;
$carta$;

-- Resultado en pgAdmin. Incluye los productos que ya estaban guardados.
SELECT categoria, count(*) AS cantidad
FROM public.productos
GROUP BY categoria
ORDER BY categoria;
