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

| Workload | Change | Measurement and limit |
| --- | --- | --- |
| Idle, 30 minutes, every feature on, island closed | 003 to 007 | Average CPU at most 0.2 percent of one core. App and helpers together at most 50 MiB. No poll, repeated timer, helper start or frame. |
| Open Home | 006 | From the click or the shortcut to the first frame, p95 at most 100 ms over 100 openings for each input. The hover time does not count. |
| Panel lifecycle | 006 | Open and close 1000 times and wait 60 seconds. The footprint grows by at most 5 MiB. The number of observers is the same as before. |
| Open island, no input | 006 | After the motion ends, the app sends no frame for 60 seconds. A visible countdown is the only exception. |
| Music paused, 30 minutes | 005 | The idle limits hold with the adapter process included. |
| Three tasks, one event per second for 5 minutes | 007 | At most 65 MiB for the app and all helpers. No admitted request is lost. |
| Request to screen | 007 | From the start of the helper to the frame, p95 at most 100 ms over 1000 events at 10 per second. |
| Tool call with hooks | 007 | The median extra time is at most 50 ms, with the app open and with the app closed. |
| Eight idle hours | 007 | The median footprint of the last 5 minutes is at most 5 MiB above the first 5 minutes. |

The owner deferred the idle run of change 004 on 2026-12-23, because it takes long and holds up the features. The limits stay. Task 006/2.2 measures it with every feature on. Until then nobody knows the idle cost of the everyday features.

Measure on battery and on power for the idle run. Include sleep, wake, lock and unlock in one run. Low CPU alone does not prove that polling stopped, so read the trace too.

## Tools

The [process sampler](development.md#measure-a-process) reads CPU, footprint, wakeups and disk use of any process. `Benchmarks/run.sh` adds the workloads. Task 011/1.2 writes it with the suite `everyday`, and task 007/6.1 adds the suite `assistants`.

Each suite exits with an error if a value is missing or over its limit. The report names the commit, the Mac, the build, each run and its unit. A separate build with the flag `BENCH` measures the first frame. The released app contains no measurement code.

For a comparison, run the versions in turn, three times each, with the same workload. First compare the number of accepted and refused events, then the time. A run that did less work is not faster.
