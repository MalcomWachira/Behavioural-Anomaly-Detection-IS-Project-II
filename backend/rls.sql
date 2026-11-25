-- Run after first start (tables are created by TypeORM). Table names: dispatch, inventory.
ALTER TABLE dispatch ENABLE ROW LEVEL SECURITY;
CREATE POLICY dispatch_aor ON dispatch USING (origin_aor = current_setting('app.aor', true) OR current_setting('app.role', true) = 'Administrator');
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
CREATE POLICY inventory_aor ON inventory USING (warehouse_aor = current_setting('app.aor', true) OR current_setting('app.role', true) = 'Administrator');
-- Wiring still needed: per request, run SET LOCAL app.aor = '<user aor>'; SET LOCAL app.role = '<role>'; on the query connection.
