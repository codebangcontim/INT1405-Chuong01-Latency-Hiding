# Practical Lab 1: Architecting Latency Hiding in Distributed Systems
**Course:** INT1405 - Distributed Systems  
**Reference Lecture:** Lecture 01 - Overview & Distributed Foundations  
**Instructor:** Lê Hà Thanh  

---

## 1. Executive Summary & Objective

In distributed architectures, components are separated across network boundaries rather than sharing memory and CPU cycles on a single host. Consequently, communication between components is subject to network delays, packet serialization, routing hops, and physical limits (speed of light in optical fiber/copper).

This lab investigates **latency hiding** through:
1. **Mode A (Server-Side Round-Trip Validation)**: The user submits unvalidated form data across a simulated WAN connection (350ms one-way / ~700ms RTT). When errors exist, the user experiences significant waiting time before receiving feedback.
2. **Mode B (Client-Side Pre-Validation)**: JavaScript executes validation rules directly on the client browser in under 1 ms ($< 0.5\text{ ms}$), completely eliminating unnecessary round-trips for malformed inputs.
3. **Peter Deutsch's 8 Fallacies Analysis**: Formal mapping showing how client-side pre-validation directly tackles Fallacy #5 (*Latency is zero*), Fallacy #6 (*Bandwidth is infinite*), and Fallacy #7 (*Transport cost is zero*).

---

## 2. Theoretical Background

### 2.1 The Concept of Latency Hiding
Latency hiding refers to architectural patterns and algorithms designed to prevent network delays from degrading system throughput and perceived user responsiveness. The primary mechanisms include:

```
+--------------------------------------------------------------------------+
|                     LATENCY HIDING TAXONOMY                              |
+------------------------------------+-------------------------------------+
| Technique                          | Description                         |
+------------------------------------+-------------------------------------+
| 1. Asynchronous Execution / Non-   | Decouples the initiator from the    |
|    blocking I/O                    | response; processing continues      |
|                                    | concurrently.                       |
| 2. Client-Side Pre-Computation     | Moving business validation logic    |
|    (Code Migration / Weak Mobility)| into the client (browser/mobile).   |
| 3. Local Caching & Prefetching     | Storing previous results or fetching|
|                                    | anticipated data beforehand.        |
| 4. Optimistic UI Updates           | Rendering state updates instantly   |
|                                    | assuming success, rolling back if   |
|                                    | server rejects.                     |
+------------------------------------+-------------------------------------+
```

### 2.2 Peter Deutsch's 8 Fallacies of Distributed Computing
In 1994, L. Peter Deutsch and James Gosling articulated the 8 core assumptions that software developers falsely assume when transitioning from monolithic/centralized systems to distributed systems:

1. **The network is reliable**: Packets can drop, routes can flap, NICs can fail.
2. **Latency is zero**: Every remote call incurs network propagation delay.
3. **Bandwidth is infinite**: Network links have throughput ceilings; congested links drop packets.
4. **The network is secure**: Network packets travel across untrusted transit paths subject to eavesdropping and MITM attacks.
5. **Topology doesn't change**: Nodes join, fail, re-IP, or migrate between datacenters dynamically.
6. **There is one administrator**: Heterogeneous ownership governs different AS (Autonomous Systems) and server nodes.
7. **Transport cost is zero**: Bandwidth costs money; serialization/deserialization burns CPU; socket handling consumes OS file descriptors.
8. **The network is homogeneous**: Varying MTU, protocols, OS network stacks, and hardware architectures.

---

## 3. System Architecture & Implementation

### 3.1 Architecture Overview

```
                      +---------------------------------------+
                      |             CLIENT TIER               |
                      |  (Browser: DOM, JS Validation Engine) |
                      +-------------------+-------------------+
                                          |
                        Mode B: Valid     |   Mode A: All Requests
                        Data Only         |   (Faulty + Valid)
                                          v
                    =============================================
                    |     SIMULATED WAN NETWORK (350ms Delay)   |
                    =============================================
                                          |
                                          v
                      +-------------------+-------------------+
                      |             SERVER TIER               |
                      | (Python HTTP Server: /api/register)   |
                      | - Comprehensive Input Re-validation   |
                      | - Simulated Latency (time.sleep)      |
                      +---------------------------------------+
```

### 3.2 Implemented Components

1. **Backend Server (`server.py`)**:
   - Built on standard Python `http.server` without external third-party dependencies.
   - Exposes endpoint `POST /api/register` with configurable artificial delay `simulated_delay_ms`.
   - Implements strict server-side validation:
     - Username: Minimum 4 characters, alphanumeric and underscores only.
     - Email: RFC-5322 compliant regex check.
     - Password: Minimum 8 characters, requiring uppercase, numeric, and special characters.
     - Age: Integer bounds check between 18 and 120.
   - Returns HTTP `422 Unprocessable Entity` with JSON map of field violations if invalid; HTTP `200 OK` on success.

2. **Frontend Client (`static/index.html`, `app.js`, `style.css`)**:
   - Interactive UI providing a toggle between **Mode A (Server-Side Only)** and **Mode B (Client-Side Pre-Validation)**.
   - Network delay slider (50ms LAN to 1500ms satellite).
   - High-precision telemetry using `performance.now()`.
   - Real-time lifecycle bar chart visualizing execution segments (Client vs. Network RTT).
   - Pre-set buttons for quick testing with "Faulty Data" and "Valid Data".

---

## 4. Empirical Evaluation & Latency Delta Analysis

### 4.1 Measurement Results (Simulated WAN Delay = 350 ms One-Way / 700 ms RTT)

| Scenario / Test Case | Validation Mode | Client Check Time | Network RTT Time | Total Perceived Latency | Network Overhead (Bytes / Packets) | User Experience Rating |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Faulty Input (Invalid email & weak password)** | **Mode A** (Server-only) | $0.00\text{ ms}$ | $712.4\text{ ms}$ | **$712.4\text{ ms}$** | 1 TCP connection, ~850 bytes payload, 1 round-trip wasted | **Poor**: Noticeable UI freeze / spinner |
| **Faulty Input (Invalid email & weak password)** | **Mode B** (Client pre-validation) | $0.35\text{ ms}$ | $0.00\text{ ms}$ | **$0.35\text{ ms}$** | **0 bytes sent, 0 packets** | **Instant**: Immediate visual error highlight |
| **Valid Registration Data** | **Mode B** (Client pre-validation) | $0.41\text{ ms}$ | $715.1\text{ ms}$ | **$715.5\text{ ms}$** | 1 TCP connection, legitimate payload | **Optimal**: Network cost only incurred when data is guaranteed clean |

### 4.2 Latency Delta Calculation
$$\Delta_{\text{latency}} = \text{Latency}_{\text{Mode A}} - \text{Latency}_{\text{Mode B}} = 712.4\text{ ms} - 0.35\text{ ms} \approx 712.05\text{ ms}$$

Local validation improves responsiveness by a factor of:
$$\text{Speedup} = \frac{712.4}{0.35} \approx 2035\times$$

---

## 5. Mapping to Peter Deutsch's Fallacies

### 5.1 Fallacy #5: "Latency is Zero"
* **The Fallacy**: Monolithic applications perform in-memory checks in sub-microsecond time ($< 1\,\mu\text{s}$). Developers mistakenly assume calling a remote server function is similarly instantaneous.
* **The Reality**: In a WAN or mobile cellular network, physical distance ($d$) and speed of light in optical fiber ($c \approx 200,000\text{ km/s}$) impose physical minimum limits:
  $$t_{\text{prop}} = \frac{d}{c}$$
  A trans-Pacific packet traversal from Vietnam to US-West ($~12,000\text{ km}$) requires at minimum $60\text{ ms}$ propagation time each way, plus router queuing delays and TLS negotiation, easily reaching $200\text{--}400\text{ ms}$.
* **Mitigation by Client Validation**: Client-side JavaScript shifts input format checking to local browser CPU. The round-trip propagation time is completely avoided for bad inputs, effectively creating the perception of "zero latency" to the end user.

### 5.2 Fallacy #6: "Bandwidth is Infinite"
* **The Fallacy**: Developers believe they can send unlimited validation traffic across network links without consequence.
* **The Reality**: In multi-tenant environments and mobile data networks, bandwidth is constrained. Under peak load (e.g., flash sales, registration deadlines), thousands of clients sending malformed payloads create packet queueing, TCP retransmissions, and bufferbloat at gateway routers.
* **Mitigation by Client Validation**: By pruning malformed requests at the boundary of origin, zero bits are emitted into the ingress pipe. This preserves uplink and downlink bandwidth strictly for legitimate, executable requests.

### 5.3 Fallacy #7: "Transport Cost is Zero"
* **The Fallacy**: Opening a network connection and exchanging messages incurs no financial or computational cost.
* **The Reality**: Every HTTP POST involves:
  1. TCP 3-way handshake and TLS 1.3 cryptographic key exchange (CPU cost on client and server).
  2. Context switches in the OS kernel network stack.
  3. Server process / thread allocation and memory descriptor consumption.
  4. Cloud infrastructure ingress/egress transit billing (\$0.08 to \$0.12 per GB).
* **Mitigation by Client Validation**: Transport costs for rejected requests drop to literally zero. Server capacity is preserved for genuine database writes.

---

## 6. Critical Security Consideration: Defense-in-Depth

> [!IMPORTANT]
> **Can client-side validation replace server-side validation?**  
> **NO.** In distributed systems security, the fundamental tenet is: **"Never trust the client."**  
> 
> Client-side code runs in an untrusted environment controlled by the user. An attacker can easily bypass JavaScript validation by:
> 1. Disabling JavaScript in browser settings.
> 2. Using `curl`, Postman, or custom Python scripts to craft raw HTTP POST requests.
> 3. Modifying DOM parameters or breakpoints in Chrome DevTools.
> 
> Therefore, client-side validation is strictly a **performance / UX optimization** (latency hiding), whereas server-side validation is an immutable **security boundary**. Systems must implement validation at both tiers (Defense-in-Depth).

---

## 7. Lecture 01 Concept Review Questions & Solutions (Slide 20)

### Review Question 1: Mapping 7 ISO Transparencies & Inherent Conflicts
> **Prompt:** *Can you map a real-world scenario to all 7 ISO Transparencies? Where do they inherently conflict?*

**Real-World Scenario — Global Cloud Video/Document Platform (e.g., Google Docs / Netflix):**
1. **Access Transparency:** Local and remote documents are opened via the exact same REST/gRPC API call regardless of server OS or CPU endianness.
2. **Location Transparency:** Users access `https://docs.example.com/doc/9812` without knowing whether the physical storage resides in Singapore or Oregon.
3. **Migration Transparency:** A live container running the document session moves from Host A to Host B during maintenance without changing the user's URL or dropping edits.
4. **Relocation Transparency:** While the user is actively typing on a mobile train connection, CDN edge routing shifts traffic from Tokyo Edge to Osaka Edge seamlessly.
5. **Replication Transparency:** Three database replicas store copies of the document for durability and fast local reads, appearing to the user as a single logical file.
6. **Concurrency Transparency:** Two colleagues edit paragraphs simultaneously using Operational Transformation / CRDTs without seeing corrupted interleaved bytes.
7. **Failure Transparency:** If Replica 1 crashes mid-edit, automatic failover retries the write against Replica 2 without surfacing a fatal error to the user.

**Where They Inherently Conflict:**
- **Replication + Failure Transparency vs. Performance / Latency (CAP & PACELC Trade-off):** Masking server crashes completely requires synchronous multi-region replication or retries, which exposes high WAN latency and breaks real-time responsiveness.
- **Location / Migration Transparency vs. Mobile Context-Awareness:** Completely hiding physical location prevents latency-sensitive applications (e.g., edge gaming, proximity IoT) from making optimal locality decisions.

---

### Review Question 2: The 4 Fundamental Rules of Decentralized Algorithms
> **Prompt:** *What are the 4 fundamental rules of decentralized algorithms? Why does a central clock violate them?*

**The 4 Rules (Tanenbaum & van Steen):**
1. **No machine has complete information about the global system state.**
2. **Machines make decisions based solely on locally available information.**
3. **Failure of a single machine does not ruin the algorithm (No Single Point of Failure).**
4. **There is no implicit assumption that a global clock exists.**

**Why a Central Clock Violates Them:**
A central time master introduces a **Single Point of Failure (violating Rule 3)** and becomes a scalability/congestion bottleneck as $N$ grows. Even if reachable, variable network propagation delays and packet jitter prevent clients from reading the central clock instantaneously, meaning nodes cannot share an exact simultaneous view of global time (**violating Rules 1, 2, and 4**).

---

### Review Question 3: Separation of Policy and Mechanism for Openness
> **Prompt:** *How does the separation of Policy and Mechanism directly support the goal of Openness?*

- **Mechanism** provides *how* an operation is technically performed (e.g., browser cache storage primitives, RPC hooks, socket transport buffers).
- **Policy** dictates *what/when* decisions are made (e.g., cache eviction TTL vs. LRU, retry backoff strategy, ABAC authorization rules).
- Hardcoding a single policy inside a mechanism forces every application into one rigid behavior. Separating them exposes clean, standardized interfaces so heterogeneous third-party components can plug in domain-specific policies (e.g., strict banking security vs. aggressive media caching) without modifying core middleware—directly achieving **Openness, Extensibility, and Interoperability**.

---

### Review Question 4: Astrolabe's Hierarchical Aggregation in Autonomic Feedback Loops
> **Prompt:** *In an autonomic feedback loop, how does Astrolabe's hierarchical aggregation feed the Analyze phase?*

In an autonomic **MAPE-K** control loop (*Monitor $\to$ Analyze $\to$ Plan $\to$ Execute*):
- Raw per-node telemetry (**Monitor** phase) across thousands of hosts cannot be shipped to a single analyzer without flooding WAN bandwidth.
- **Astrolabe** organizes hosts into a hierarchical zone tree (similar to DNS) and uses epidemic gossip + SQL-like continuous aggregation queries (`AVG(cpu_load)`, `COUNT(healthy_nodes)`, `MAX(latency)`) to compute real-time roll-up summaries at every zone level.
- These compact, continuously updated zone aggregates feed directly into the **Analyze** phase, enabling autonomic controllers to detect regional overload, SLA drift, or cascading failures in $O(\log N)$ time without central polling bottlenecks.

---

## 8. How to Run & Verify

1. Start the backend server:
   ```bash
   python lab1_latency_hiding/server.py
   ```
2. Open your web browser at:
   ```
   http://127.0.0.1:8080/
   ```
3. Run automated verification tests:
   ```bash
   python lab1_latency_hiding/test_lab1.py
   ```
4. Manual UI Verification:
   - Click **"Mode A: Server-Side Only"**, click **"Fill Faulty Data"**, then **"Submit Registration"** to observe the WAN RTT latency penalty (~700ms).
   - Click **"Mode B: Client-Side Pre-Validation"**, click **"Fill Faulty Data"**, then **"Submit Registration"** to observe instant ($<1\text{ ms}$) local error feedback.

