import { Client } from "pg";
import { NextRequest,NextResponse } from "next/server";
const client = new Client({
    connectionString:process.env.DATABASE_URL
})

export async function GET(){
    await client.connect();

    const res = await client.query(`SELECT * FROM daily_ticker_mv`);
  await client.end();

  return NextResponse.json(res.rows);
}
