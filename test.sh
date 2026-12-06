#!/usr/bin/env bash
set -euo pipefail

ENDPOINT="${1:-}"
if [[ -z "$ENDPOINT" ]]; then
  echo "Usage: ./test.sh https://script.google.com/macros/s/YOUR_ID/exec"
  exit 1
fi

echo "1) Health check (GET)"
echo "Expected: {\"ok\":true}"
curl -sL "$ENDPOINT"
echo -e "\n"

echo "2) Valid 'online' submission"
echo "Expected: {\"ok\":true}"
curl -sL -H "Content-Type: text/plain;charset=utf-8" \
  -d '{"form":"online","answers":{"joined":"Live while it was happening","rating":5,"quality":"Smooth","length":"Just right","clarity":"Yes","favourite":["Praise and worship","The word"],"again":"Yes","fix":"Nothing, was great","name":"Test Student"}}' \
  "$ENDPOINT"
echo -e "\n"

echo "3) Valid 'anonymous' submission"
echo "Expected: {\"ok\":true}"
curl -sL -H "Content-Type: text/plain;charset=utf-8" \
  -d '{"form":"anonymous","answers":{"message":"Please pray for my exams this week.","topic":"Prayer need","audience":"Pastor only"}}' \
  "$ENDPOINT"
echo -e "\n"

echo "4) Valid 'general' submission"
echo "Expected: {\"ok\":true}"
curl -sL -H "Content-Type: text/plain;charset=utf-8" \
  -d '{"form":"general","answers":{"about":"Sunday service","rating":4,"working":"The worship team was focused","improve":"Start 5 minutes earlier","followup":"No"}}' \
  "$ENDPOINT"
echo -e "\n"

echo "5) Invalid form id"
echo "Expected: {\"ok\":false,\"error\":\"Unknown form\"}"
curl -sL -H "Content-Type: text/plain;charset=utf-8" \
  -d '{"form":"invalid_form","answers":{"message":"Hello"}}' \
  "$ENDPOINT"
echo -e "\n"

echo "6) Oversized body (> 20 KB)"
echo "Expected: {\"ok\":false,\"error\":\"Invalid or oversized request\"}"
BIG_TEXT=$(python3 -c "print('a' * 21000)" 2>/dev/null || printf 'a%.0s' {1..21000})
curl -sL -H "Content-Type: text/plain;charset=utf-8" \
  -d "{\"form\":\"anonymous\",\"answers\":{\"message\":\"$BIG_TEXT\",\"topic\":\"Suggestion\",\"audience\":\"Anyone on the team\"}}" \
  "$ENDPOINT"
echo -e "\n"
