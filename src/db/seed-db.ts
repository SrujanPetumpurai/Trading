import { Client } from "pg";

const pgClient = new Client({
    connectionString:process.env.DATABASE_URL
})

async function initializeDB(){
    await pgClient.connect();
              await pgClient.query(`DROP TABLE IF EXISTS "tata_prices"`)
    await pgClient.query(`
        CREATE TABLE "tata_prices"(
            time            TIMESTAMP WITH TIME ZONE NOT NULL,
            price   DOUBLE PRECISION,
            volume      DOUBLE PRECISION,
            currency_code   VARCHAR (10)
        );
        
        SELECT create_hypertable('tata_prices', 'time', 'currency_code', 2);
    `);

    await pgClient.query(`
        CREATE MATERIALIZED VIEW IF NOT EXISTS klines_1m AS
        SELECT
            time_bucket('1 minute', time) AS bucket,
            first(price, time) AS open,
            max(price) AS high,
            min(price) AS low,
            last(price, time) AS close,
            sum(volume) AS volume,
            currency_code
        FROM tata_prices
        GROUP BY bucket, currency_code;
    `);

    await pgClient.query(`
        CREATE MATERIALIZED VIEW IF NOT EXISTS klines_1h AS
        SELECT
            time_bucket('1 hour', time) AS bucket,
            first(price, time) AS open,
            max(price) AS high,
            min(price) AS low,
            last(price, time) AS close,
            sum(volume) AS volume,
            currency_code
        FROM tata_prices
        GROUP BY bucket, currency_code;
    `);

    await pgClient.query(`
        CREATE MATERIALIZED VIEW IF NOT EXISTS klines_1w AS
        SELECT
            time_bucket('1 week', time) AS bucket,
            first(price, time) AS open,
            max(price) AS high,
            min(price) AS low,
            last(price, time) AS close,
            sum(volume) AS volume,
            currency_code
        FROM tata_prices
        GROUP BY bucket, currency_code;
    `);

    
            await pgClient.query(`
            CREATE MATERIALIZED VIEW IF NOT EXISTS daily_ticker_mv AS
            SELECT
            currency_code AS symbol,
            first(price, time) AS first_price,
            last(price, time) AS last_price,
            max(price) AS high,
            min(price) AS low,
            (last(price, time) - first(price, time)) AS price_change,
            CASE 
                WHEN first(price, time) = 0 THEN 0
                ELSE ((last(price, time) - first(price, time)) / first(price, time)) * 100
            END AS price_change_percent,
            SUM(volume) AS volume,
            SUM(price * volume) AS quote_volume,
            COUNT(*) AS trades
            FROM tata_prices
            WHERE time > now() - interval '1 day'
            GROUP BY currency_code;
            `);
            await pgClient.end();
    console.log("Database initialized successfully");
}   

initializeDB().catch(console.error)