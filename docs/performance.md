# Resource budgets

The shipped app observes changes. Measurement happens in a separate harness. This plan proposes initial acceptance thresholds for a release build on an Apple silicon MacBook running macOS 27. They are targets awaiting a device run.

## Idle contract

After the final event and any short transition, app code must stop initiating work. No interval checks, heartbeat, log tail scan, process enumeration, periodic screen inspection, repeating animation, usage refresh or timer based reconciliation. Use native callbacks or an explicit user action. A lost connection changes the affected rows to unknown. Reconnect on a new producer event or explicit request.

Associate every one shot deadline with a pending user action or an in flight operation. Cancel it on teardown. Never renew a deadline merely because time passed. Inactive features hold no observers. Use Instruments outside the app to inspect CPU, wakeups, file activity, allocations and rendering.

## Device protocol

1. Record revision, hardware, unified memory, OS build, toolchain, power source, Low Power Mode, display topology, refresh rate, thermal state and enabled features. Build in Release. Keep workload and assets fixed.
2. Warm up the panel once. Close it and allow 60 seconds for teardown. Start an external process trace. Include the app and all helpers. Record peak concurrent totals, including short lived processes. Keep process counts separate to explain peaks.
3. For comparisons, interleave three baseline and three candidate runs on the same machine. Use a fixed replay seed. Check accepted, rejected and final state counts before comparing time or memory. Discard interrupted runs with a recorded reason. Report every valid result and the median. Trace hot spots in a separate diagnostic run.
4. Calculate CPU as combined CPU seconds divided by elapsed wall seconds times 100, where one core equals 100 percent. Memory means summed physical footprints in MiB. Record per process figures too. Use a monotonic clock for latency. Sort values and take nearest rank p95. A missing counter or an incompatible profile means the check is pending.
5. Keep traces local. Commit a redacted summary using [the evidence template](verification/template.md). Review a budget change separately with a trace and a decision record.

## Workloads

| Workload | Measurement and proposed pass condition |
| --- | --- |
| Idle, 30 minutes | Each run averages at most 0.2 percent of one core. Combined steady footprint stays at or below 50 MiB. Zero app initiated polls, recurring timers, helper launches, display link ticks or redraw loops. |
| Ten sessions | Ten interleaved sessions update for five minutes. Peak combined footprint stays at or below 80 MiB while collapsed. |
| Expanded | Open the list with ten sessions. Peak footprint stays at or below 120 MiB. A static panel emits no continuous rendering after transitions settle. |
| GPU | Use the Core Animation and Metal traces to attribute work. Compare the stable 60 second windows before and after opening. Require zero recurring app initiated frame submissions in the quiet windows. Record compositor activity separately. |
| Event latency | Replay 1000 state changes at 10 per second. From helper entry to first visible updated frame, p95 must be at most 100 ms. Missing expected updates fail the run. |
| Burst | Replay 10000 events in 60 seconds through 20 sessions. Verify the final state, queue high water mark, duplicate count and all rejected IDs. Reject silent loss or any missing accepted request. |
| Panel lifecycle | Expand and dismiss 1000 times. After a 60 second cool down, retained footprint may grow by at most 5 MiB. Observer counts return to baseline. |
| Soak | Eight hours idle after warm up. Compare median footprint over the first and last five minutes. Growth must stay at or below 5 MiB. Repeat a real interaction at the end. |

Test on battery and external power. Include sleep and wake, lock and unlock, two displays becoming one and the top screen edge. Correlate the trace with event counts. A low CPU reading alone cannot prove that polling stopped.

## Harness interface

Task 4.1 delivers `Benchmarks/run.sh` for the Mac. It accepts `--suite smoke` for the short deterministic replay and `--suite release` for all device workloads. The report includes the revision, environment, units, per run observations, workload counts and trace identifiers. The release suite requires the trace summary and its raw local artifact identifiers. Exit nonzero for missing observations, failed assertions or incompatible runs. Never ship the harness in the app. The slow suite runs outside the ten minute per task Verify timeout and gates release separately.
