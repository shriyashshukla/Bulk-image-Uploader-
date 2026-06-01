import mongoose from 'mongoose';
import dns from 'dns';

// Proactively configure ipv4first default resolution order if supported to avoid dual-stack issues
if (dns && dns.setDefaultResultOrder) {
  try {
    dns.setDefaultResultOrder('ipv4first');
  } catch (e) {
    // ignore
  }
}

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/bulk_upload_art';

interface MongooseCache {
  conn: mongoose.Connection | null;
  promise: Promise<mongoose.Connection> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongoose: MongooseCache | undefined;
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export async function connectToDatabase(): Promise<mongoose.Connection> {
  if (cached!.conn) {
    return cached!.conn;
  }

  if (!cached!.promise) {
    const connectWithRetry = async (retryWithDnsOverride = true): Promise<mongoose.Connection> => {
      const opts = {
        bufferCommands: false,
        serverSelectionTimeoutMS: 10000, // 10 seconds timeout
      };

      try {
        console.log('Attempting MongoDB connection...');
        const mongooseInstance = await mongoose.connect(MONGODB_URI, opts);
        console.log('MongoDB connection established successfully!');
        return mongooseInstance.connection;
      } catch (error: any) {
        console.error('MongoDB connection attempt failed:', error.message || error);
        
        // Check for DNS SRV lookup issues (querySrv, ECONNREFUSED, ENOTFOUND, timeout)
        const isDnsIssue = 
          error.message.includes('querySrv') || 
          error.message.includes('ECONNREFUSED') || 
          error.message.includes('ENOTFOUND') ||
          error.message.includes('selection timed out');

        if (retryWithDnsOverride && isDnsIssue) {
          console.warn('Potential Windows c-ares SRV lookup issue detected. Injecting Google Public DNS fallback servers...');
          try {
            // Set DNS servers to Google Public DNS
            dns.setServers(['8.8.8.8', '8.8.4.4']);
            if (dns.setDefaultResultOrder) {
              dns.setDefaultResultOrder('ipv4first');
            }
            console.log('Retrying MongoDB connection with custom DNS configurations...');
            return await connectWithRetry(false); // Avoid recursive retry loops
          } catch (dnsErr: any) {
            console.error('Failed to configure custom DNS fallbacks:', dnsErr.message || dnsErr);
          }
        }
        
        throw error;
      }
    };

    cached!.promise = connectWithRetry();
  }

  try {
    cached!.conn = await cached!.promise;
  } catch (e) {
    cached!.promise = null;
    throw e;
  }

  return cached!.conn;
}

