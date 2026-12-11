module.exports = {
  apps: [{
    name: "questify",
    cwd: __dirname,
    script: "bot.js",
    instances: 1,
    exec_mode: "fork",
    autorestart: true,
    restart_delay: 5000,
    kill_timeout: 30000,
    watch: false,
    env: { NODE_ENV: "production" },
  }],
};
