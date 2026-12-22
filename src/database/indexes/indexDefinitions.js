export const INDEX_DEFINITIONS = [
  {
    name: 'idx_projects_user_id',
    table: 'projects',
    columns: ['user_id']
  },
  {
    name: 'idx_documents_collection_id',
    table: 'documents',
    columns: ['collection_id']
  },
  {
    name: 'idx_documents_created_at',
    table: 'documents',
    columns: ['created_at']
  },
  {
    name: 'idx_documents_updated_at',
    table: 'documents',
    columns: ['updated_at']
  }
];

console.log('NEXORA INDEX DEFINITIONS: READY');
