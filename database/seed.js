const { Pool } = require('pg');

async function seedDatabase() {
  const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'refree_db',
    password: process.env.DB_PASSWORD || 'password',
    port: process.env.DB_PORT || 5432,
  });

  try {
    console.log('Seeding database with sample data...');

    // Sample services data
    const sampleServices = [
      {
        provider: 'AWS',
        name: 'EC2 t3.medium',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4,
            storage: 20,
            networkPerformance: 'Up to 5 Gigabit'
          }
        },
        pricing: {
          hourly: 0.0416,
          monthly: 30.37,
          annual: 364.4,
          region: 'us-east-1'
        },
        availability: {
          regions: ['us-east-1', 'us-west-2', 'eu-west-1'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Auto Scaling', 'Load Balancing', 'Spot Instances']
      },
      {
        provider: 'Azure',
        name: 'Standard B2s',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 4,
            storage: 8,
            networkPerformance: 'Moderate'
          }
        },
        pricing: {
          hourly: 0.0496,
          monthly: 36.21,
          annual: 434.5,
          region: 'East US'
        },
        availability: {
          regions: ['East US', 'West US 2', 'West Europe'],
          uptime: 99.95,
          sla: '99.95%'
        },
        features: ['Auto Scaling', 'Load Balancing', 'Hybrid Benefit']
      },
      {
        provider: 'GCP',
        name: 'e2-standard-2',
        category: 'compute',
        specifications: {
          compute: {
            vcpus: 2,
            memory: 8,
            storage: 10,
            networkPerformance: 'Up to 4 Gbps'
          }
        },
        pricing: {
          hourly: 0.0670,
          monthly: 48.91,
          annual: 586.9,
          region: 'us-central1'
        },
        availability: {
          regions: ['us-central1', 'us-west1', 'europe-west1'],
          uptime: 99.99,
          sla: '99.99%'
        },
        features: ['Auto Scaling', 'Load Balancing', 'Sustained Use Discounts']
      }
    ];

    // Insert sample services
    for (const service of sampleServices) {
      await pool.query(`
        INSERT INTO services (provider, name, category, specifications, pricing, availability, features)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        service.provider,
        service.name,
        service.category,
        JSON.stringify(service.specifications),
        JSON.stringify(service.pricing),
        JSON.stringify(service.availability),
        service.features
      ]);
    }

    // Sample scoring configuration
    await pool.query(`
      INSERT INTO scoring_configurations (name, weights, service_types)
      VALUES ($1, $2, $3)
    `, [
      'Default Configuration',
      JSON.stringify({ cost: 40, performance: 30, reliability: 20, features: 10 }),
      ['compute', 'storage', 'database']
    ]);

    console.log('Database seeded successfully!');

  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };