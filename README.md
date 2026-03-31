# Tunnel CLI

SSH tunnel manager.

## Setup

```bash
npm install
```

## Usage

```bash
# Add tunnel config
tunnel add db -H server.com -u admin -L 3307:localhost:3306

# List tunnels
tunnel list

# Start tunnel
tunnel start db

# Quick tunnel
tunnel local 3000 localhost 3000 user@server.com

# Quick without saving
tunnel quick user@server.com -L 8080:localhost:80
```

## License

MIT
