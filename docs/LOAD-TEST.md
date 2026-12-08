# Matchmaking load test

The test used the local Cloudflare Workers runtime through Wrangler. Each tier opened all WebSocket connections together, joined matchmaking, and sent three distinct valid words per player in a burst near the start of each round. The 100-player tier also held connections through the full 60-second round and checked both final scores. An export rebuild interrupted the first 100-player attempt. The table records the completed rerun.

| Simultaneous players | Human matches | Accepted submissions | Session p95 | Join to match p95 | Submission p95 | Final results checked |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 20 | 10 | 60 | 86 ms | 26 ms | 17 ms | — |
| 50 | 25 | 150 | 102 ms | 27 ms | 36 ms | — |
| 100 | 50 | 300 | 224 ms | 97 ms | 56 ms | 100 |

Session latency includes the connection and initial session reply. Matchmaking latency starts at the join message and ends at match assignment. Submission latency measures the round trip to server validation. P95 is the 95th percentile. The completed runs had zero client errors. These figures exclude internet latency and reflect a single machine with three submissions per player.

## 5,000-player target

Gramzy has verified 100 simultaneous active players locally. Capacity for 5,000 concurrent players or a burst of 5,000 arrivals is unverified. The current implementation sends all matchmaking and round traffic to one Durable Object. It also writes the shared state snapshot and scans active rooms and connected sockets as it handles updates.

Cloudflare documents a soft limit of 1,000 requests per second per Durable Object, with practical throughput depending on the work an object performs. For a workload example, 5,000 players making 15 submissions each in 60 seconds would generate 1,250 submission messages per second on average, before joins, reconnects, and end-of-round events. [Cloudflare Durable Object limits](https://developers.cloudflare.com/durable-objects/platform/limits/)

The proposed path is to split matchmaking into multiple queues and give each active match its own Durable Object. Validate that architecture in staging with staged ramps and bursts up to 5,000, including repeated submissions, reconnects, and simultaneous round endings. Record tail latency, error and reconnect rates, result correctness, and operating cost.
