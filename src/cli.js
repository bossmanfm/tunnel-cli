const { Command } = require('commander');
const chalk = require('chalk');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, execSync } = require('child_process');

const TUNNEL_DIR = path.join(os.homedir(), '.tunnel-cli');
const CONFIG_FILE = path.join(TUNNEL_DIR, 'tunnels.json');

const program = new Command();

function ensureConfig() {
  if (!fs.existsSync(TUNNEL_DIR)) fs.mkdirSync(TUNNEL_DIR, { recursive: true });
  if (!fs.existsSync(CONFIG_FILE)) fs.writeFileSync(CONFIG_FILE, JSON.stringify({ tunnels: {} }, null, 2));
  return JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
}

program
  .name('tunnel')
  .description('SSH tunnel manager')
  .version('1.0.0');

program
  .command('add <name>')
  .description('Add tunnel configuration')
  .requiredOption('-H, --host <host>', 'SSH host')
  .requiredOption('-u, --user <user>', 'SSH user')
  .option('-p, --port <port>', 'SSH port', '22')
  .option('-L, --local <local>', 'Local port (format: localPort:remoteHost:remotePort)')
  .option('-R, --remote <remote>', 'Remote port forward')
  .option('-i, --key <key>', 'SSH private key')
  .action((name, options) => {
    const config = ensureConfig();
    
    config.tunnels[name] = {
      host: options.host,
      user: options.user,
      port: parseInt(options.port),
      local: options.local,
      remote: options.remote,
      key: options.key
    };

    saveConfig(config);
    console.log(chalk.green(`✅ Tunnel saved: ${name}`));
  });

program
  .command('list')
  .description('List saved tunnels')
  .action(() => {
    const config = ensureConfig();
    const tunnels = Object.keys(config.tunnels);

    if (tunnels.length === 0) {
      console.log(chalk.gray('No tunnels saved'));
      return;
    }

    console.log(chalk.cyan('\n🚇 Saved Tunnels:\n'));
    tunnels.forEach(name => {
      const t = config.tunnels[name];
      console.log(`${name.padEnd(15)} ${t.user}@${t.host}:${t.port}`);
      if (t.local) console.log(`                 Local: ${t.local}`);
      if (t.remote) console.log(`                 Remote: ${t.remote}`);
    });
    console.log();
  });

program
  .command('start <name>')
  .description('Start tunnel')
  .action((name) => {
    const config = ensureConfig();
    const tunnel = config.tunnels[name];

    if (!tunnel) {
      console.log(chalk.red(`❌ Tunnel not found: ${name}`));
      return;
    }

    const args = ['-N'];
    
    if (tunnel.key) args.push('-i', tunnel.key);
    if (tunnel.local) args.push('-L', tunnel.local);
    if (tunnel.remote) args.push('-R', tunnel.remote);
    
    args.push('-p', tunnel.port.toString());
    args.push(`${tunnel.user}@${tunnel.host}`);

    console.log(chalk.cyan(`\n🚇 Starting tunnel: ${name}`));
    console.log(chalk.gray(`ssh ${args.join(' ')}\n`));
    console.log(chalk.gray('Press Ctrl+C to stop\n'));

    try {
      spawn('ssh', args, { stdio: 'inherit' });
    } catch (error) {
      console.log(chalk.red(`❌ Error: ${error.message}`));
    }
  });

program
  .command('quick <user@host>')
  .description('Quick tunnel without saving')
  .option('-L, --local <local>', 'Local port forward')
  .option('-p, --port <port>', 'SSH port', '22')
  .action((target, options) => {
    const [user, host] = target.split('@');
    
    const args = ['-N'];
    if (options.local) args.push('-L', options.local);
    args.push('-p', options.port);
    args.push(target);

    console.log(chalk.cyan('\n🚇 Starting quick tunnel...\n'));
    console.log(chalk.gray('Press Ctrl+C to stop\n'));

    try {
      spawn('ssh', args, { stdio: 'inherit' });
    } catch (error) {
      console.log(chalk.red(`❌ Error: ${error.message}`));
    }
  });

program
  .command('remove <name>')
  .description('Remove tunnel config')
  .action((name) => {
    const config = ensureConfig();
    if (!config.tunnels[name]) {
      console.log(chalk.red(`❌ Tunnel not found: ${name}`));
      return;
    }
    delete config.tunnels[name];
    saveConfig(config);
    console.log(chalk.green(`✅ Removed: ${name}`));
  });

program
  .command('local <localPort> <remoteHost> <remotePort> [user@host]')
  .description('Quick local port forward')
  .action((localPort, remoteHost, remotePort, target) => {
    if (!target) {
      console.log(chalk.red('❌ Please specify user@host'));
      return;
    }

    const args = ['-N', '-L', `${localPort}:${remoteHost}:${remotePort}`, target];
    
    console.log(chalk.cyan(`\n🚇 Forwarding localhost:${localPort} → ${remoteHost}:${remotePort}`));
    console.log(chalk.gray('Press Ctrl+C to stop\n'));

    try {
      spawn('ssh', args, { stdio: 'inherit' });
    } catch (error) {
      console.log(chalk.red(`❌ Error: ${error.message}`));
    }
  });

program.parse();
