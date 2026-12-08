export const LINUX_COMMAND_GROUPS = [
  {
    num: '01', title: 'Core shell basics (daily use)', badge: 'Start Here',
    note: 'Example: journalctl -u kea-dhcp4 | grep ERROR | tail -20',
    items: [
      ['ls, cd, pwd, cat, less, head, tail -f', 'Navigate and read files live'],
      ['grep, egrep', 'Search text (your most-used tool for logs)'],
      ['awk, sed, cut, sort, uniq, wc', 'Slice, filter, and count log output'],
      ['find, xargs', 'Locate files and run commands across many items'],
      ['vim / nano', 'Edit configuration files'],
      ['history, man, --help', 'Look up command history and flags'],
      ['| (pipe), >, >>, tee', 'Chain commands and save diagnostic output'],
    ],
  },
  {
    num: '02', title: 'Logs and systemd (the heart of triage)', badge: 'Start Here',
    items: [
      ['journalctl -u <service>', 'Inspect logs for one systemd service'],
      ['journalctl -f / -b / --since "1 hour ago"', 'Follow live logs, current boot, or time window'],
      ['dmesg -T', 'Kernel messages with timestamps (hardware, PCIe, disk, NIC errors)'],
      ['systemctl status|start|stop|restart <svc>', 'Inspect and manage background daemons'],
      ['systemctl list-units --failed', 'List every failed unit on the host'],
      ['/var/log/', 'Directory where additional system and installer logs live'],
    ],
  },
  {
    num: '03', title: 'Remote access', badge: 'Bastion',
    items: [
      ['ssh user@host / ssh -J jumphost host', 'Connect to hosts, including via a jump bastion'],
      ['scp, rsync', 'Copy diagnostic bundles and config files'],
      ['tmux / screen', 'Keep remote sessions alive across disconnects with multiple panes'],
      ['tsh ssh, tsh kube login, tsh ls', 'Teleport zero-trust bastion and Kubernetes access'],
    ],
  },
  {
    num: '04', title: 'Networking', badge: 'L1 – L7',
    items: [
      ['ip addr / link / route / neigh', 'Check interfaces, carrier link, routing table, and ARP neighbors'],
      ['ping, ping6, traceroute, mtr', 'Test IPv4/IPv6 reachability and trace hop-by-hop packet loss'],
      ['ss -tulpn', 'List open TCP/UDP ports and listening processes'],
      ['dig, nslookup, host', 'Verify forward (A) and reverse (PTR) DNS lookups'],
      ['tcpdump -i <iface> port 67 or port 68', 'Capture live DHCP/PXE packets on the wire'],
      ['curl -v, openssl s_client -connect host:443', 'Test HTTPS endpoints and inspect TLS handshake/certs'],
      ['ethtool <iface> / ethtool -m <iface>', 'Check NIC link speed and optical transceiver DOM telemetry'],
      ['lldpctl', 'See the exact Top-of-Rack switch port a server is cabled into'],
      ['chronyc tracking, timedatectl', 'Check NTP clock synchronization and drift'],
    ],
  },
  {
    num: '05', title: 'Certificates (mTLS)', badge: 'PKI',
    items: [
      ['openssl x509 -in cert.pem -text -noout', 'Inspect certificate subject, SANs, issuer, and dates'],
      ['openssl x509 -enddate -noout -in cert.pem', 'Check certificate expiration timestamp'],
      ['openssl verify -CAfile ca.pem cert.pem', 'Validate a certificate against its CA chain of trust'],
    ],
  },
  {
    num: '06', title: 'Hardware and out-of-band management', badge: 'BMC / Metal',
    items: [
      ['ipmitool chassis status', 'Query BMC power and chassis state'],
      ['ipmitool power cycle', 'Hard power-cycle the server through the BMC'],
      ['ipmitool sol activate', 'Open Serial-Over-LAN console even when SSH is down'],
      ['ipmitool sensor list / sel list', 'Read thermal/voltage sensors and BMC System Event Log'],
      ['curl -k -u user:pass https://bmc/redfish/v1/Systems', 'Query modern Redfish REST API inventory & health'],
      ['lspci -vv', 'Inspect PCIe bus devices, lanes, and link training status'],
      ['lsblk, lscpu, lsmem, free -h', 'Check block disks, CPU topology, and memory'],
      ['dmidecode', 'Read physical BIOS/motherboard/DIMM slot labels'],
      ['smartctl -a /dev/sdX, nvme list', 'Inspect SATA/SAS and NVMe drive health'],
      ['sensors', 'Read host temperature and fan speeds'],
      ['screen /dev/ttyS0 115200 / minicom', 'Attach directly to a serial console port'],
    ],
  },
  {
    num: '07', title: 'Kubernetes (kubectl)', badge: 'Orchestration',
    items: [
      ['kubectl get pods -n <namespace>', 'List pods and status inside a namespace'],
      ['kubectl describe pod <pod>', 'Read detailed pod conditions and scheduling/pull events'],
      ['kubectl logs <pod> -f / --previous', 'Stream live logs or inspect a previously crashed container'],
      ['kubectl exec -it <pod> -- bash', 'Open an interactive shell inside a running pod'],
      ['kubectl port-forward <pod> 8080:80', 'Forward a local port to a cluster service or UI'],
      ['kubectl get events --sort-by=.metadata.creationTimestamp', 'View recent cluster events in chronological order'],
    ],
  },
  {
    num: '08', title: 'Boot and install context (PXE / DHCP side)', badge: 'Turnup',
    items: [
      ['less /var/lib/kea/kea-leases4.csv', 'Inspect active and stale Kea DHCPv4 leases'],
      ['keactrl / Kea control socket', 'Manage Kea daemons and query subnet pools'],
      ['tail -f <dhcp/tftp/http boot logs>', 'Watch network boot servers live during tray turnup'],
      ['/var/log/installer/, autoinstall YAML', 'Diagnose Ubuntu Subiquity OS installation failures'],
    ],
  },
  {
    num: '09', title: 'Process and resource checks', badge: 'Performance',
    items: [
      ['ps aux, top, htop', 'Inspect running processes and CPU/RAM usage'],
      ['df -h, du -sh', 'Check disk usage (100% full / or /var crashes services)'],
      ['lsof', 'Inspect open files, sockets, and bound ports'],
      ['uptime, vmstat, iostat', 'Check load average, memory paging, and disk I/O wait'],
    ],
  },
  {
    num: '10', title: 'Scripting basics', badge: 'Automation',
    items: [
      ['Bash: variables, if, for, $?, set -e', 'Read and write safe shift automation scripts'],
      ['Python: json and yaml modules', 'Read turnup workflow scripts and parse configs'],
      ['jq / yq', 'Parse and filter JSON (Redfish/Temporal) and YAML API output'],
    ],
  },
];

export const LINUX_LEARNING_ORDER = [
  '1. Shell basics, grep, journalctl, systemctl',
  '2. ssh, tmux, networking (ip, dig, tcpdump)',
  '3. kubectl',
  '4. ipmitool, Redfish with curl + jq, ethtool, lspci',
  '5. openssl certificate checks',
  '6. Bash / Python reading skills',
];

export const HOME_LAB_TIP = 'Practice for free: install Ubuntu in a VM (VirtualBox), set up a small DHCP/DNS server, break it on purpose, and fix it using logs. For Kubernetes use minikube or kind. For BMC/IPMI, try an OpenBMC QEMU simulator with ipmitool.';

export const DIAGNOSTIC_RUNBOOK = {
  whyFour: 'Every hyperscale outage breaks at one of 4 independent boundaries: Software/Config (Service logs), OS-to-Silicon (Kernel & memory), Out-of-Band Chassis/Power (BMC SEL), or Physical Fiber (Link telemetry). Using just these 4 orthogonal sources lets you split any incident in half with 2 independent checks — proving the true fault domain without guessing or replacing healthy hardware.',
  pillars: [
    {
      id: 'journal',
      name: '1. Service logs',
      tools: 'systemctl / journalctl',
      layer: 'Software, Config & Daemons',
      color: '#38bdf8',
      why: 'Shows what running applications, deployments, identity configs, and routing/DHCP daemons are complaining about — plus exact timestamps of recent releases or changes.',
      clues: 'TypeError after release v2.8 · 401 staging audience (CHG-204) · BGP carrier DOWN · PXE-E51 / VLAN 110 · Duplicate signatures · 410 Gone (CHG-188).',
      tickets: 'Start here on almost EVERY ticket — essential for Code bugs, Config drift, Duplicates, Invalid reports, Network daemons, and correlating deploy timelines.',
    },
    {
      id: 'kernel',
      name: '2. Kernel & memory',
      tools: 'dmesg · MCE / EDAC / PCIe AER',
      layer: 'OS-to-Silicon Hardware Boundary',
      color: '#a78bfa',
      why: 'Reports low-level hardware traps seen by the Linux kernel: CPU Machine Check Exceptions (MCE), ECC RAM errors down to the exact DIMM (EDAC), and PCIe bus link failures (AER).',
      clues: 'EDAC MC0: UE on DIMM_B1 · MCE memory read error · PCIe AER receiver error on slot 4 · OR "0 errors" to rule out hardware!',
      tickets: 'Crashing/panicking compute nodes (RAM), missing GPUs/accelerators (PCIe), or proving hardware is healthy during software/config incidents.',
    },
    {
      id: 'bmc',
      name: '3. BMC event log',
      tools: 'IPMI / SEL / Redfish',
      layer: 'Out-of-Band Physical Truth',
      color: '#f59e0b',
      why: 'Runs on a tiny independent computer on the motherboard — so it stays alive even when Linux freezes! Gives hardware-verified proof of power loss, slot presence, thermals, and ECC faults.',
      clues: 'SEL: AC lost on PSU_A / PDU-A breaker · Uncorrectable ECC DIMM_B1 · Slot 4 presence intermittent · Safe isolated maintenance status.',
      tickets: 'Power feed outages (A/B PDU), corroborating kernel RAM/PCIe faults before dispatching a DC Technician, and verifying rack health.',
    },
    {
      id: 'optics',
      name: '4. Link telemetry',
      tools: 'DOM (dBm) / CRC counters',
      layer: 'Physical Fiber & Layer 1 Fabric',
      color: '#10b981',
      why: 'Measures real optical laser strength (Rx/Tx in dBm) and corrupted frame counters (CRC) on Top-of-Rack & Spine transceivers — instantly distinguishing dirty/broken fiber from software bugs.',
      clues: 'Rx -18.4 dBm (low light) · Contaminated LC connector · 14,208 CRC errors · Spine B Loss of Signal (LOS) · OR nominal -2.1 dBm to clear fiber.',
      tickets: 'Packet loss, flapping ports, degraded ECMP/Spine uplinks, and verifying fiber cleanliness before swapping switches or motherboards.',
    },
  ],
  matrix: [
    { ticket: 'App 500s after Deploy (SRE-2804)', check: ['Service logs', 'Kernel & memory'], clue: 'TypeError after v2.8 + clean kernel/hardware', domain: 'Code regression', action: 'Roll back release -> Retest -> Close' },
    { ticket: 'Auth / Token 401 Drift (INFRA-1922)', check: ['Service logs', 'BMC event log'], clue: '401 staging audience (CHG-204) + healthy host', domain: 'Configuration', action: 'Restore approved config -> Retest -> Close' },
    { ticket: 'Packet Loss / Link Flaps (TURNUP-4101)', check: ['Service logs', 'Link telemetry'], clue: 'CRC errors + Rx -18.4 dBm contaminated LC optic', domain: 'Physical hardware', action: 'DC Tech CRR Step 1: Clean Optic ($0) -> Retest' },
    { ticket: 'Compute Node Memory Crash (HW-3310)', check: ['Kernel & memory', 'BMC event log'], clue: 'EDAC/MCE UE + BMC SEL both cite DIMM_B1', domain: 'Physical hardware', action: 'DC Tech CRR: Clean -> Reseat -> Replace RAM ($450)' },
    { ticket: 'Missing PCIe GPU Card (HW-3349)', check: ['Kernel & memory', 'BMC event log'], clue: 'PCIe AER Slot 4 + intermittent slot presence', domain: 'Physical hardware', action: 'DC Tech CRR: Clean -> Reseat PCIe ($0) -> Retest' },
    { ticket: 'Rack Power Feed A Lost (FAC-1104)', check: ['Service logs', 'BMC event log'], clue: 'PSU_A AC lost / PDU-A breaker; Feed B at 61%', domain: 'Physical hardware', action: 'Preserve Feed B! Dispatch Restore Feed A -> Retest' },
    { ticket: 'ECMP Spine Black Hole (NET-5018)', check: ['Service logs', 'Link telemetry'], clue: 'BGP advertises Spine B while uplink has LOS', domain: 'Configuration', action: 'Network Lab: Withdraw B -> Repair -> Advertise -> Probe' },
    { ticket: 'PXE / DHCP Boot Stuck (TURNUP-4188)', check: ['Service logs', 'Kernel & memory'], clue: 'PXE-E51 VLAN 110 != 120 + NIC hardware OK', domain: 'Configuration', action: 'Network Lab: VLAN 120 Relay -> DORA -> PXE & DNS -> Probe' },
    { ticket: 'Duplicate Outage Report (SUP-7712)', check: ['Service logs'], clue: 'Exact same v2.8 TypeError signature as INC-1002', domain: 'Duplicate', action: 'DRV Board: Link Duplicate -> INC-1002' },
    { ticket: 'Retired Staging URL Alert (SUP-7740)', check: ['Service logs'], clue: 'Documented 410 Gone (CHG-188); prod URL 200 OK', domain: 'Invalid report', action: 'DRV Board: Reject invalid report with evidence' },
  ],
};

export const VIDEO_TRACKS = [
  {
    id: 'dc-arch',
    category: 'Datacenter architecture',
    links: [
      { title: 'Google Data Center 360° Tour', source: 'Google Cloud Tech', url: 'https://www.youtube.com/watch?v=zDAYZU4A3w0' },
      { title: "What's Inside a Data Center? Key Components Explained", source: 'DES Technologies', url: 'https://www.youtube.com/watch?v=NWg9GdMNoZk' },
      { title: 'Inside a 36 Megawatt Data Center: The Power, Cooling and Fiber', source: 'Lawrence Systems · 30 min', url: 'https://www.youtube.com/watch?v=gsN_CJJDy_o' },
      { title: 'Data Center Cooling: cold aisle containment', source: 'The Engineering Mindset', url: 'https://www.youtube.com/watch?v=vZkA0z9JRgw' },
      { title: 'Spine and Leaf Architecture Explained', source: 'Networking with H', url: 'https://www.youtube.com/watch?v=51z5vQYjDD0' },
    ],
  },
  {
    id: 'net-foundations',
    category: 'Networking foundations',
    links: [
      { title: 'OSI Model: A Practical Perspective', source: 'Practical Networking', url: 'https://www.youtube.com/watch?v=LkolbURrtTs' },
      { title: 'What is Subnetting? Subnetting Mastery Part 1', source: 'Practical Networking', url: 'https://www.youtube.com/watch?v=BWZ-MHIhqjM' },
      { title: 'VLAN Explained', source: 'PowerCert', url: 'https://www.youtube.com/watch?v=jC6MJTh9fRE' },
      { title: 'ARP Explained', source: 'PowerCert', url: 'https://www.youtube.com/watch?v=cn8Zxh9bPio' },
      { title: 'What is the TCP 3-Way Handshake', source: 'Hussein Nasser', url: 'https://www.youtube.com/watch?v=bW_BILl7n0Y' },
      { title: 'What is BGP? An Introduction', source: 'Eye on Tech · 2 min', url: 'https://www.youtube.com/watch?v=A1KXPpqlNZ4' },
    ],
  },
  {
    id: 'dhcp',
    category: 'DHCP',
    links: [
      { title: 'DHCP Explained', source: 'PowerCert', url: 'https://www.youtube.com/watch?v=e6-TaH5bkjo' },
      { title: 'DHCP and the DORA Process', source: 'StormWind Studios', url: 'https://www.youtube.com/watch?v=0Dp7YoR0SLE' },
      { title: 'DHCP Relay Agent / IP Helper Address', source: 'Physical Logik', url: 'https://www.youtube.com/watch?v=IbPj58Q8AEA' },
    ],
  },
  {
    id: 'dns-ntp-certs',
    category: 'DNS, NTP and certificates',
    links: [
      { title: 'How a DNS Server Works', source: 'PowerCert', url: 'https://www.youtube.com/watch?v=mpQZVYPuDGU' },
      { title: 'DNS Explained in 100 Seconds', source: 'Fireship', url: 'https://www.youtube.com/watch?v=UVR9lhUGAyU' },
      { title: 'What is Network Time Protocol (NTP)?', source: 'I-MEDITA', url: 'https://www.youtube.com/watch?v=UKWrZKNMltU' },
      { title: 'Digital Certificates: Chain of Trust', source: 'Dave Crabbe', url: 'https://www.youtube.com/watch?v=heacxYUnFHA' },
    ],
  },
  {
    id: 'netboot',
    category: 'Building servers (network boot and install)',
    links: [
      { title: 'What is network booting (PXE)?', source: 'Sheridan Computers', url: 'https://www.youtube.com/watch?v=2P0ndc0_OaQ' },
      { title: 'Give Your PXE Wings! Bootstrapping Explained', source: 'USENIX SREcon20', url: 'https://www.youtube.com/watch?v=wEPORWOjLjg' },
      { title: 'BIOS and UEFI As Fast As Possible', source: 'Techquickie', url: 'https://www.youtube.com/watch?v=zIYkol851dU' },
      { title: 'Getting Started with cloud-init', source: 'Learn Linux TV · 23 min', url: 'https://www.youtube.com/watch?v=exeuvgPxd-E' },
    ],
  },
  {
    id: 'hw-oob',
    category: 'Hardware and out-of-band management',
    links: [
      { title: 'Learn about IPMI, OOB, iDRAC, iLO', source: 'Computer Port IT Solutions', url: 'https://www.youtube.com/watch?v=zDJPAZj7QBc' },
      { title: 'IPMI is Dead, Long Live Redfish', source: 'The Linux Foundation · optional', url: 'https://www.youtube.com/watch?v=nBCjuuOjxRQ' },
      { title: 'Computer memory explained: ECC, registered, buffered RAM', source: 'Scan Business', url: 'https://www.youtube.com/watch?v=-iq4yA78Qvc' },
    ],
  },
  {
    id: 'linux',
    category: 'Linux',
    links: [
      { title: 'How To Manage Linux Services with systemctl and journalctl', source: 'Akamai Developers', url: 'https://www.youtube.com/watch?v=3kl62YSU9XA' },
      { title: 'Linux Performance & Troubleshooting Full Course', source: 'Alpha Brains Courses · 2 hrs, optional', url: 'https://www.youtube.com/watch?v=SUFKMi6pb5k' },
    ],
  },
  {
    id: 'kubernetes',
    category: 'Kubernetes',
    links: [
      { title: 'Kubernetes Crash Course for Absolute Beginners', source: 'TechWorld with Nana · ~70 min', url: 'https://www.youtube.com/watch?v=s_o8dwzRlu4' },
      { title: 'Troubleshooting Pods in CrashLoopBackOff, Pending and ImagePullBackOff', source: 'TechyWithLorna', url: 'https://www.youtube.com/watch?v=ULitVDnqy8Y' },
    ],
  },
  {
    id: 'sre-ops',
    category: 'SRE operations and incidents',
    links: [
      { title: "What's the Difference Between DevOps and SRE?", source: 'Google Cloud Tech', url: 'https://www.youtube.com/watch?v=uTEL8Ff1Zvk' },
      { title: 'SLIs, SLOs, SLAs, oh my!', source: 'Google Cloud Tech', url: 'https://www.youtube.com/watch?v=tEylFyxbDLE' },
      { title: 'Incident Management in SRE Explained', source: 'Tech Tutorials with Piyush', url: 'https://www.youtube.com/watch?v=NUmOZ3nnS7I' },
      { title: 'Postmortem Culture at Google', source: 'Conf42 · optional', url: 'https://www.youtube.com/watch?v=qgHWzQ2zcqQ' },
    ],
  },
];

export const STUDY_SHEETS = [
  {
    id: 'scope-triage',
    title: 'Scope Triage & Split-in-Half Mental Model',
    tag: 'Data Center Architecture',
    points: [
      'Scope tells you where to look: 1 machine -> that server; 1 rack -> ToR switch, VLAN, or rack PDU; many racks -> shared spine, Kea DHCP, CoreDNS, or image server.',
      'Dual independent paths: If the BMC answers but the data IP does not, power and management work — isolate the data path (NIC, cable, ToR port, VLAN, BGP, or OS).',
      'Split DHCP/PXE failures in half: "Did the request reach Kea?" MAC seen + no offer = Kea config (pool/reservation/giaddr). MAC never seen = cable, switch port, VLAN, or relay.',
      'AI/TPU clusters add a dedicated high-speed accelerator interconnect (ICI / Optical Circuit Switches) plus higher power and liquid/cold-aisle thermal requirements.',
    ],
  },
  {
    id: 'turnup-phases',
    title: '5-Phase Bare-Metal Turnup Lifecycle',
    tag: 'Server Boot & Provisioning',
    points: [
      'Phase 1 — Power & Firmware: A/B PDU feeds, BMC/Redfish online, UEFI POST checks RAM & PCIe trays.',
      'Phase 2 — Network Boot (iPXE & Kea DHCP): Broadcast UDP 68->67, ToR relay stamps `giaddr`, Kea returns IP + gateway + boot file.',
      'Phase 3 — OS Autoinstall (Subiquity / cloud-init): Downloads image & writes configs. A hang here surfaces in Temporal as `RunAutoinstall` / `ActivityTaskTimedOut`.',
      'Phase 4 — First Boot & Enrollment: NTP syncs clock, PKI/mTLS certificates enroll, CoreDNS A & PTR records verified via `dig` & `dig -x`.',
      'Phase 5 — Qualification & CoC: Optical link checks (DOM light levels, zero flaps, neighbor verification), DIMM/PCIe burn-in, then Certificate of Completion (CoC).',
    ],
  },
  {
    id: 'command-cheat',
    title: 'SRE Triage Command & Symptom Cheat Sheet',
    tag: 'Linux, K8s & Hardware',
    points: [
      'Networking: `ip a` / `ip -6 a`, `ip route`, `dig host` & `dig -x ip` (A vs PTR match). TCP timeout = firewall/down; Connection refused = host alive, port closed. MTU mismatch = small pings work, large transfers hang.',
      'IPv4 CIDR quick sizes: `/24 = 256` (254 hosts), `/25 = 128`, `/26 = 64`, `/27 = 32`, `/28 = 16`, `/30 = 4`. Private: `10/8`, `172.16/12`, `192.168/16`. BGP runs on TCP 179.',
      'Linux & Hardware: `systemctl status` + `journalctl -u` (software); `dmesg -T` + `edac` CE vs UE + `PCIe AER` floods (hardware); `df -h` (100% full `/` or `/var` crashes services); `openssl x509` + NTP clock check.',
      'Kubernetes (`kubectl -n <ns>`): `CrashLoopBackOff` (starts & crashes), `Pending` (cannot schedule), `ImagePullBackOff` (registry/tag/auth), `OOMKilled` (memory limit hit).',
      'Wedged BMC ladder (15-min box): Check neighbor BMCs -> remote Redfish/IPMI reset -> in-band reset if OS is up -> dispatch Physical Tray Power Cycle via NetBox coordinates.',
    ],
  },
];

export const INTERVIEW_QA = [
  {
    q: 'A whole new rack gets no IP addresses during turnup. Walk through your triage order.',
    a: '1) Scope: Every server in one rack failed together, so look at what they share (ToR switch, VLAN, DHCP relay, or Kea subnet config). 2) Split the problem in half: Check Kea DHCP logs for any incoming packets from that rack. If Kea sees packets (`DHCP4_PACKET_DROP: no subnet selected`), fix the `giaddr` subnet/scope/reservation in Kea. If Kea sees nothing, inspect the ToR switch VLAN, access/trunk tagging, and DHCP relay (`ip helper-address`).',
  },
  {
    q: 'An entire rack is unreachable over the data network, even though all servers are powered on.',
    a: '1) Test out-of-band BMC reachability first — if BMCs answer, the servers have power and management works, confirming a data-network fault. 2) Check the Top-of-Rack switch uplinks and BGP sessions (TCP 179) to the Spine switches. If BGP is down, servers still have valid IPs internally but the rack subnet is no longer advertised to the rest of the fabric.',
  },
  {
    q: 'How do you use the OSI model practically when debugging a failing server?',
    a: 'Walk bottom-up: Layer 1 (Physical) = bad fiber optic, dirty LC connector, no carrier light. Layer 2 (Data Link) = wrong VLAN on access port, missing ARP entry. Layer 3 (Network) = wrong subnet/default gateway, asymmetric routing, BGP down. Layer 4 (Transport) = TCP timeout (firewall/dropped) vs connection refused (nothing listening). Layers 5–7 (App) = missing DNS A/PTR record, expired mTLS cert / NTP drift, or HTTP 500 code bug.',
  },
  {
    q: 'A DNS record looks wrong after a server is reimaged. What is the clean fix order?',
    a: 'Check both forward (`dig host`) and reverse (`dig -x ip`) lookups to spot missing records, stale cached entries, or A/PTR mismatches. Never hand-edit generated zone files if automation owns them: verify NetBox/DCIM source of truth -> fix the record in NetBox -> let DNS automation regenerate -> verify with `dig` and `dig -x`.',
  },
  {
    q: 'What makes a Data Center Technician hardware dispatch ticket 100% actionable?',
    a: 'Translate every logical error (EDAC DIMM, PCIe bus address, ToR port) into exact physical NetBox/Foundry coordinates: Rack ID, RU slot, Machine/Host name, exact Port/DIMM/Slot label, observed evidence, and one unambiguous action (Clean, Reseat, Cable Dance, Replace, or Physical Tray Power Cycle) — so the technician never has to guess or ask follow-up questions.',
  },
];
