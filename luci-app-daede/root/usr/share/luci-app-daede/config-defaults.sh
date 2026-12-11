#!/bin/sh
# [INPUT]: installed package defaults and existing UCI settings.
# [OUTPUT]: missing default values without overwriting user settings.
# [POS]: Package initialization and reset operations reuse these defaults.
# [PROTOCOL]: Update this header on change, then check AGENTS.md
# Shared installation/reset defaults. Optional directory is an isolated UCI tree.
set -eu
if [ "$#" -gt 0 ]; then
	config_dir="$1"
	mkdir -p "$config_dir/.uci"
	uci() { /sbin/uci -c "$config_dir" -t "$config_dir/.uci" "$@"; }
fi

if ! uci -q get dae.config.lan_interface >/dev/null 2>&1; then
	uci -q set dae.config.lan_interface='br-lan'
fi
if ! uci -q show dae | grep -q "=group$"; then
	g="$(uci add dae group)"
	uci -q set "dae.$g.name=proxy"
	uci -q set "dae.$g.policy=min_moving_avg"
fi
if ! uci -q get dae.routing >/dev/null 2>&1; then
	uci -q set dae.routing=routing
	uci -q set dae.routing.private_direct=1
	uci -q set dae.routing.cn_direct=1
	uci -q set dae.routing.block_ads=0
	uci -q set dae.routing.fallback=proxy
fi
if ! uci -q get dae.dns >/dev/null 2>&1; then
	uci -q set dae.dns=dns
	uci -q set dae.dns.cn_upstream='udp://dns.alidns.com:53'
	uci -q set dae.dns.fallback_upstream='tcp+udp://dns.google:53'
	uci -q set dae.dns.response_ttl='0'
fi
# 2026-09-11: leave geo sources empty; acceleration is an explicit Updates-menu choice.
if ! uci -q get daede.config.geoip_url >/dev/null 2>&1; then
	uci -q set daede.config.geoip_url=''
fi
if ! uci -q get daede.config.geosite_url >/dev/null 2>&1; then
	uci -q set daede.config.geosite_url=''
fi
if ! uci -q get daede.config.edition >/dev/null 2>&1; then
	uci -q set daede.config.edition='VIP'
fi
if ! uci -q get daede.config.upstream_base >/dev/null 2>&1; then
	uci -q set daede.config.upstream_base='1.16.2-r1'
fi
uci -q commit dae
uci -q commit daede
