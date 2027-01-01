# wickwatch

> wickwatch is a self-hosted, open-source (AGPL-3.0) dashboard to monitor and control trading bots. Its first adapters run cTrader bots (cBots) in Docker containers through the cTrader CLI. It shows accounts, bot instances, positions, deals and logs, starts and stops bots, and tracks prop-firm challenge limits (for example FTMO and The Trading Pit). It is a hobby project, free of charge, with no commercial variant. Current version: {{version}}.

wickwatch watches and controls bots; it does not trade by itself, contains no strategies and is not financial advice. It is not affiliated with Spotware (cTrader) and includes no cTrader software. The name is always written in lower case.

## What it does

- Overview of all accounts (balance, equity, today's P&L, open positions, pending orders) and all bot instances (status, uptime, last log line), with alerts for stopped, crashed, disconnected or silent bots.
- Sign of life: an alert, and per instance a restart, when a bot that logs signs of life stays silent although its market is open.
- Instances: start, stop, restart; create bots from an uploaded algo with a form built from its parameters; load and download `.cbotset` parameter files; every save is a version that can be restored; parameter templates.
- Emergency stop per account: stops its bots, cancels its orders, closes its positions (with confirmation, audit-logged). A bot created in wickwatch that could not be stopped is stopped again until it is down, with an alert meanwhile.
- Prop challenges: profit target, daily loss, max drawdown (static, trailing, trailing on end-of-day balance), minimum trading days and duration; a warning before the firm closes an account that has gone too long without an executed trade; an optional loss guard runs the emergency stop before a limit is used up.
- Statistics: closed trades of all accounts compared by bot, instance, symbol, account, direction, month, tag, weekday or time of day, with filters for each and a heatmap of weekday by time of day (trades, win rate, profit factor, R, net result, max. drawdown, winning and losing streaks), with CSV export. Amounts in different currencies are never added up.
- Trade journal: a note and tags on every trade, a page with the closed trades of all accounts, and a calendar with the result of each day.
- Open risk: what the open positions of all accounts lose if every stop loss is hit, per account next to what is left until its loss limits and per market across accounts, with an alert when it is more than that.
- Schedules: pause bots on weekends, on exchange holidays and around economic news. Holiday calendars for NYSE/Nasdaq, Xetra, London, Euronext, Tokyo and Hong Kong and one for CFDs on gold and US indices are included; own ones can be imported from an .ics file.
- Notifications to Telegram, Slack, Discord or ntfy; heartbeat to services like Healthchecks.io.
- REST API with OpenAPI docs and API tokens; a read-only MCP (Model Context Protocol) endpoint for AI assistants, also with statistics, trades and the open risk.
- Built-in login with optional two-factor authentication (TOTP), read-only users, credentials encrypted at rest, Docker reached only through a docker-socket-proxy.
- Dark and light mode, English and German, usable on a phone.

## Quick start

```sh
docker run --rm -p 3000:3000 -e MASTER_KEY="$(openssl rand -base64 32)" -v wickwatch-data:/app/data ghcr.io/wickwatch/wickwatch:{{version}}
```

The image starts with a demo adapter (fake accounts, instances, positions and logs), so no broker or bots are needed to try it.

## Guides

- [cTrader in Docker: run cBots with the cTrader CLI]({{siteUrl}}/ctrader-docker/): step-by-step guide with docker run and Compose, restart policies and common errors, then what wickwatch adds
- [Prop-firm challenge limits]({{siteUrl}}/prop-firm-challenges/): challenge profiles, alerts, the loss guard and its limits
- [AI assistants through MCP]({{siteUrl}}/mcp/): what the read-only MCP endpoint offers and how to connect a client

## Docs

- [README]({{repo}}/blob/main/README.md): features, architecture, quick start
- [User guide]({{repo}}/blob/main/docs/USER-GUIDE.md): from the first login to a running prop challenge
- [Install guide]({{repo}}/blob/main/deploy/INSTALL.md): step by step on a Linux server
- [Deployment]({{repo}}/blob/main/deploy/README.md): running real bots, reverse proxy
- [Configuration]({{repo}}/blob/main/docs/CONFIGURATION.md): all settings
- [MCP]({{repo}}/blob/main/docs/MCP.md): connecting AI clients to the read-only MCP endpoint
- [Prop firms]({{repo}}/blob/main/docs/PROP-FIRMS.md): rules on devices, IP addresses and automation
- [Adapters]({{repo}}/blob/main/docs/ADAPTERS.md): contracts for other brokers, runtimes and parameter formats
- [Bot contract]({{repo}}/blob/main/docs/BOT-CONTRACT.md): what a bot can log for wickwatch to read
- [Security]({{repo}}/blob/main/SECURITY.md): security model and reporting
- [OpenAPI document]({{repo}}/blob/main/docs/openapi.json)

## Optional

- [Roadmap]({{repo}}/blob/main/docs/ROADMAP.md)
- [Changelog]({{repo}}/blob/main/CHANGELOG.md)
- [Project page]({{siteUrl}}/) ([German]({{siteUrl}}/de/))
