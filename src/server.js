import './database/schema.js';
import './database/storage/storageSchema.js';
import { createDatabaseIndexes } from './database/indexes/indexManager.js';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import authRoutes from './routes/authRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import collectionRoutes from './routes/collectionRoutes.js';
import documentRoutes from './routes/documentRoutes.js';
import securityRulesRoutes from './routes/securityRulesRoutes.js';
import clientDocumentRoutes from './routes/clientDocumentRoutes.js';
import clientKeyRoutes from './routes/clientKeyRoutes.js';
import storageBucketRoutes from './routes/storageBucketRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

const app = express();
const PORT = process.env.PORT || 3000;

createDatabaseIndexes();

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10kb' }));

app.get('/', (req, res) => {
  res.json({
    name: 'NEXORA',
    slogan: 'Your Backend. Your Control.',
    status: 'online',
    version: '1.0.0'
  });
});

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'NEXORA Backend',
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/projects/:projectKey/storage', storageBucketRoutes);
app.use('/api/projects/:projectKey/security-rules', securityRulesRoutes);
app.use('/api/projects/:projectKey/collections', collectionRoutes);
app.use('/api/projects/:projectKey/collections/:collectionName/documents', documentRoutes);
app.use('/api/projects/:projectKey/client-keys', clientKeyRoutes);
app.use('/api/client/collections/:collectionName/documents', clientDocumentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log('================================');
  console.log('       NEXORA BACKEND');
  console.log('================================');
  console.log(`Server running on port ${PORT}`);
  console.log(`Health: http://localhost:${PORT}/health`);
  console.log(`Auth: http://localhost:${PORT}/api/auth`);
});
