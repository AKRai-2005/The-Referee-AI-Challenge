// Database connection utility

import { Pool, PoolClient, QueryResult } from 'pg';
import { DatabaseConnection } from '../types/interfaces';

export class PostgreSQLConnection implements DatabaseConnection {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      user: process.env.DB_USER || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      database: process.env.DB_NAME || 'refree_db',
      password: process.env.DB_PASSWORD || 'password',
      port: parseInt(process.env.DB_PORT || '5432'),
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return an error after 2 seconds if connection could not be established
    });

    // Handle pool errors
    this.pool.on('error', (err) => {
      console.error('Unexpected error on idle client', err);
    });
  }

  /**
   * Execute a query with optional parameters
   */
  async query<T>(sql: string, params?: any[]): Promise<T[]> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(sql, params);
      return result.rows as T[];
    } catch (error) {
      console.error('Database query error:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Execute multiple queries in a transaction
   */
  async transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Transaction error:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Close all connections in the pool
   */
  async close(): Promise<void> {
    await this.pool.end();
  }

  /**
   * Get pool status information
   */
  getPoolStatus(): {
    totalCount: number;
    idleCount: number;
    waitingCount: number;
  } {
    return {
      totalCount: this.pool.totalCount,
      idleCount: this.pool.idleCount,
      waitingCount: this.pool.waitingCount
    };
  }

  /**
   * Test database connection
   */
  async testConnection(): Promise<boolean> {
    try {
      const result = await this.query<{ now: Date }>('SELECT NOW() as now');
      return result.length > 0;
    } catch (error) {
      console.error('Database connection test failed:', error);
      return false;
    }
  }

  /**
   * Execute a query and return a single row
   */
  async queryOne<T>(sql: string, params?: any[]): Promise<T | null> {
    const results = await this.query<T>(sql, params);
    return results.length > 0 ? results[0] : null;
  }

  /**
   * Execute a query and return the count of affected rows
   */
  async execute(sql: string, params?: any[]): Promise<number> {
    const client = await this.pool.connect();
    try {
      const result: QueryResult = await client.query(sql, params);
      return result.rowCount || 0;
    } catch (error) {
      console.error('Database execute error:', error);
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * Check if a table exists
   */
  async tableExists(tableName: string): Promise<boolean> {
    const result = await this.query<{ exists: boolean }>(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = $1
      ) as exists
    `, [tableName]);
    
    return result[0]?.exists || false;
  }

  /**
   * Get table row count
   */
  async getRowCount(tableName: string): Promise<number> {
    const result = await this.query<{ count: string }>(`
      SELECT COUNT(*) as count FROM ${tableName}
    `);
    
    return parseInt(result[0]?.count || '0');
  }

  /**
   * Vacuum and analyze table for performance
   */
  async optimizeTable(tableName: string): Promise<void> {
    await this.execute(`VACUUM ANALYZE ${tableName}`);
  }

  /**
   * Get database size information
   */
  async getDatabaseSize(): Promise<{
    database: string;
    size: string;
    prettySize: string;
  }> {
    const result = await this.query<{
      database: string;
      size: string;
      pretty_size: string;
    }>(`
      SELECT 
        current_database() as database,
        pg_database_size(current_database()) as size,
        pg_size_pretty(pg_database_size(current_database())) as pretty_size
    `);

    return {
      database: result[0].database,
      size: result[0].size,
      prettySize: result[0].pretty_size
    };
  }
}

// Singleton instance
let dbConnection: PostgreSQLConnection | null = null;

export function getDatabase(): PostgreSQLConnection {
  if (!dbConnection) {
    dbConnection = new PostgreSQLConnection();
  }
  return dbConnection;
}

export async function closeDatabase(): Promise<void> {
  if (dbConnection) {
    await dbConnection.close();
    dbConnection = null;
  }
}