const { Client } = require('pg');

const client = new Client({
  connectionString: 'postgresql://postgres.hkawigfrbwghzinmhrmx:63nj5c9EKES3VPUh@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

async function run() {
  try {
    await client.connect();
    console.log('Connected to DB');

    // Remove unused columns on the orders table
    await client.query(`
      ALTER TABLE orders 
      DROP COLUMN IF EXISTS customer_id, 
      DROP COLUMN IF EXISTS customer_code, 
      DROP COLUMN IF EXISTS customer_name, 
      DROP COLUMN IF EXISTS customer_phone, 
      DROP COLUMN IF EXISTS customer_address, 
      DROP COLUMN IF EXISTS pickup_address, 
      DROP COLUMN IF EXISTS goods_name, 
      DROP COLUMN IF EXISTS weight_kg, 
      DROP COLUMN IF EXISTS price, 
      DROP COLUMN IF EXISTS distance_km, 
      DROP COLUMN IF EXISTS surcharge, 
      DROP COLUMN IF EXISTS description, 
      DROP COLUMN IF EXISTS cod_amount;
      
      ALTER TABLE orders DROP CONSTRAINT IF EXISTS uk_cbp4qh73pfg54nmfnui2lhnws;
    `);
    
    console.log('Unused columns dropped successfully');

    
    console.log('Data deleted successfully');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

run();
