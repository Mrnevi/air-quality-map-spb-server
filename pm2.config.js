module.exports = {
  apps: [
    {
      name: 'spbaqi-sync',
      cwd: __dirname,
      script: 'sync.js',
      watch: false,
      max_memory_restart: '1G',
      log_type: 'json',
      merge_logs: true,
    },
    {
      name: 'spbaqi-api',
      cwd: __dirname,
      script: 'api.js',
      watch: false,
      max_memory_restart: '1G',
      log_type: 'json',
      merge_logs: true,
    },
  ],
};
