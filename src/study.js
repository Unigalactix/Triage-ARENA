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
