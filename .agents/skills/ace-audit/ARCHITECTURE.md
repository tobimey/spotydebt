# Architecture

## Before scanning

1. Read [ARCHITECTURE.md](../ace/shared/auditors/ARCHITECTURE.md).
2. Read the glossary in the root agents file, and `ace/GLOSSARY.md` when it exists.
3. Find the hot spots: read the commit history of the last few months and list the files and folders that change most. Scan those first. When the changes spread with no hot spot, scan wider. For each hot spot, search tickets by its path, as `ace/TICKET_TRACKER.md` says, and note the decisions they record.

## Find

What the Find section of [ARCHITECTURE.md](../ace/shared/auditors/ARCHITECTURE.md) lists. The cost a finding needs is the change cost: name the recent changes or the bug this shape made harder.

## Drop

Apply the Drop section of that file.

## Deepening a cluster

Sort each dependency of a shallow cluster into one kind to decide how the deep module is tested across its seam:

1. **In-process**: pure computation or in-memory state, no I/O. Merge modules and test through the new interface; no port.
2. **Local stand-in**: dependency with a local test double (in-memory DB or filesystem). Run the stand-in in tests; keep the seam internal.
3. **Remote, owned**: your own network service. Put a port at the seam; inject an in-memory adapter in tests and the network adapter in production.
4. **Remote, third party**: external service (such as payments). Inject as a port with a mock adapter in tests.

Write new tests at the deep module's interface asserting only caller-visible behavior, and delete the old shallow-module tests once covered.

## Bar

Highest first. File only High and Medium, rated by the Severity section of that file. Break ties as that section says.

## Ticket

Title starts with `Chore: `. Type is `Chore`. Priority is `High` for a High finding and `Medium` for a Medium one. Who this is from is Architecture Auditor. Goal is what a later editor of this code gains, in everyday words, such as one place to change how orders are priced. Task is the deep module: the modules it replaces with `path:lines`, its interface in a few lines, what sits behind the seam, the dependency kind above and how tests cross the seam, and which old tests the new ones replace. Done when is callers using the new interface, tests at that interface, the replaced tests deleted, and behavior unchanged.
