import { connectToDatabase } from './db';

export async function connectMongoDB() {
  return await connectToDatabase();
}
