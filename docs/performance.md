# Resource budgets

The shipped app observes changes. Measurement happens in a separate harness. This plan proposes initial acceptance thresholds for a release build on an Apple silicon MacBook running macOS 27. They are targets awaiting a device run.

## Idle contract

After the final event and any short transition, app code must stop initiating work. No interval checks, heartbeat, log tail scan, process enumeration, periodic screen inspection, repeating animation, usage refresh or timer based reconciliation. Use native callbacks or an explicit user action. Unexpected stream loss marks only its dependent facts uncertain. Normal helper exit preserves the observation. Reconnect on a new producer event or explicit request.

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
| Idle, 30 minutes | Each run averages at most 0.2 percent of one core. Combined steady footprint stays at or below 50 MiB. Require zero polls by the app, recurring timers, helper starts, display link ticks or redraw loops. |
| Daily use | Run separate trials with one, two and three active sessions. Replay one update per second for five minutes in each trial. Keep the list collapsed. Peak combined footprint must stay at or below 65 MiB in each run. |
| Open the list | From click or shortcut to the first usable frame, require p95 at most 100 ms over 100 openings per input with three sessions. Include the first opening after teardown. Exclude intentional hover dwell. |
| Ten sessions | Ten interleaved sessions update for five minutes. Peak combined footprint stays at or below 80 MiB while collapsed. |
| Expanded | Open the list with ten sessions. Peak footprint stays at or below 120 MiB. A static panel emits no continuous rendering after transitions settle. |
| GPU | Use the Core Animation and Metal traces to attribute work. Compare the stable 60 second windows before and after opening. The app must submit no recurring frames in the quiet windows. Record compositor activity separately. |
| Event latency | Replay 1000 state changes at 10 per second. From helper entry to first visible updated frame, p95 must be at most 100 ms. Missing expected updates fail the run. |
| Burst | Replay 10000 events in 60 seconds through 20 sessions. Check the final state, queue high water mark, duplicate count and all rejected IDs. Reject silent loss or any missing accepted request. |
| Panel lifecycle | Expand and dismiss 1000 times. After a 60 second cool down, retained footprint may grow by at most 5 MiB. Observer counts return to baseline. |
| Soak | Eight hours idle after warm up. Compare median footprint over the first and last five minutes. Growth must stay at or below 5 MiB. Repeat a real interaction at the end. |

Repeat idle, daily use and list opening for each supported desktop, plain CLI and tmux path. Run the idle check again with all integrations disabled. Require zero provider subscriptions in that run.

Test on battery and external power. Include sleep and wake, lock and unlock, two displays becoming one and the top screen edge. Correlate the trace with event counts. A low CPU reading alone cannot prove that polling stopped.

## Provider cost

Use five configurations with the same workload, power settings and provider versions. Compare three interleaved runs of each. Separate cold and warm starts. Report wall time, provider blocking time, CPU seconds, process starts, simultaneous helpers, wakeups, I/O and physical footprint.

| Run | Configuration | Comparison |
| --- | --- | --- |
| A | Native CLI without integration | Reference workflow |
| B | Resident app without hooks | Fixed cost relative to A |
| C | Hooks installed with the app closed | Cost of a failed delivery relative to A |
| D | Hooks active and panel collapsed | Incremental cost during real work |
| E | Hooks active and panel expanded | Cost of rendering and navigation relative to D |

For M0, compare the native CLI with two runs of the same hooks. Disable the listener in one run and enable it in the other. Record sample counts and distinguish cold from warm starts. These trials do not replace the five release configurations.

Measure receiver acceptance through the final receipt write or cancellation separately. The proposed 250 ms receiver limit starts at acceptance. Record time to final resource release separately. Never add the two deadlines into a new allowance.

Use external traces to measure process start to helper entry and entry to exit separately. Measure how long the CLI actually waits, including startup. The 250 ms helper deadline starts at entry. It excludes process startup.

Count every helper process, including those that never obtain a socket slot. The 16 read slots bound receiver work. They cannot limit how many helpers a provider starts. Record peak concurrency and the provider's own limits when known. If startup costs disrupt the CLI, reduce subscriptions and repeat the same workload before claiming support.

Report provider emission to visible frame separately from helper entry to visible frame. Use p50, p95, maximum and p99 when the sample supports it. Record unavailable source timestamps explicitly. Never treat a receipt timestamp as provider emission. Include the provider's incremental cost separately from app and helper totals.

Run the burst at the reducer, IPC and actual process boundary separately. At one invocation per event, the workload could start 10000 helpers in one minute. The 128 full frame bodies alone could occupy 2 MiB. Measure buffers, tasks and decoder allocations as well. Test a peer that never finishes its frame.

Count source events, attempts, admissions, duplicates, refusals, applied transitions and visible state changes. Explain every difference by event identity in synthetic runs. Separate a lost receipt from a rejected message. Compare visible state after coalescing to an independent oracle. Unexplained loss fails the run. Require zero model calls and zero extra model tokens from observation.

## Navigation trial

Compare A against E separately for plain CLI and tmux with the same operator on the same Mac. For navigation only, start E collapsed so opening the list counts toward navigation time. Use the expanded panel for the E cost trace.

Alternate the order. Run 30 attempts per configuration, ten each with 2, 5 and 10 sessions. Include both providers, identical workspace names, an ambiguous destination and an external display. Match the difficulty of each pair.

Start at the attention event and stop when the intended tab or pane receives keyboard focus. Include any manual time after fallback. Record an unfinished attempt as a failure. Report the full denominator, paired completions, false alerts, missed waits, unavailable routes, fallback frequency and unwanted focus changes.

Require zero wrong targets and zero unsolicited focus changes. Require all scripted supported routes to finish. For deliberately ambiguous cases, require refusal and instructions. Report these cases separately from timing.

Target at least 30 percent lower median time across matched supported routes relative to A. If the baseline is zero or a supported pair is incomplete, withhold a pass. This is a pilot target per operator and route. Do not pool the two routes. See the [desktop and keyboard trials](verification.md#daily-use-trials).

## Harness interface

The [process sampler](development.md#measure-a-process) already measures CPU, footprint, wakeups and disk I/O for any process. It covers no workload, frame or latency measurement.

Task 4.1 delivers `Benchmarks/run.sh` for the Mac. It accepts `--suite smoke` for the short deterministic replay and `--suite release` for all device workloads. The report includes the revision, environment, units, per run observations, workload counts and trace identifiers. The release suite requires the trace summary and its raw local artifact identifiers.

Exit nonzero for missing observations, failed assertions or incompatible runs. Never ship the harness in the app. The slow suite runs outside the ten minute per task `Verify` timeout and gates release separately.
