import pg from 'pg';

async function main() {
  const adminClient = new pg.Client({ connectionString: 'postgres://postgres:postgres@localhost:5432/postgres' });
  await adminClient.connect();

  // Create timewise role if not exists
  const roleCheck = await adminClient.query("SELECT 1 FROM pg_roles WHERE rolname = 'timewise'");
  if (roleCheck.rows.length === 0) {
    await adminClient.query("CREATE ROLE timewise WITH LOGIN SUPERUSER PASSWORD 'change-me'");
    console.log("Created role 'timewise'");
  } else {
    await adminClient.query("ALTER ROLE timewise WITH LOGIN SUPERUSER PASSWORD 'change-me'");
    console.log("Updated role 'timewise'");
  }

  // Create database timewise if not exists
  const dbCheck = await adminClient.query("SELECT 1 FROM pg_database WHERE datname = 'timewise'");
  if (dbCheck.rows.length === 0) {
    await adminClient.query("CREATE DATABASE timewise OWNER timewise");
    console.log("Created database 'timewise'");
  } else {
    console.log("Database 'timewise' already exists");
  }

  await adminClient.end();
  console.log("Database and user ready!");
}

main().catch(err => {
  console.error("Error setting up DB:", err);
  process.exit(1);
});
