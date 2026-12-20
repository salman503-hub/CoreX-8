# CoreX-8 · Interactive 8-bit CPU simulator

Watch a custom processor execute assembly one phase at a time. Edit a program, inspect the register and memory changes, then export the latest 200 phases as CSV.

## Run locally

Download and extract the repository. Open **index.html** in Chrome or Edge with cpu.js and ui.js in the same folder. No package installation or server is required.

Choose **Addition & memory**. Click **Step phase** three times to fetch, decode and execute LDA 5. Click **Run** to finish. The output should be 8. Save your edits before switching examples.

## Architecture

Separate 256-word instruction store and 256-byte data RAM. Each instruction uses an 8-bit opcode and an 8-bit operand. Six ALU operations update Z and C. SUB sets C on borrow. The three phases run sequentially without pipelining.

| Group | Instructions |
| --- | --- |
| Constants and memory | LDA, LDB, STA, LDM |
| ALU | ADD, SUB, AND, OR, XOR, NOT |
| Control and output | JMP, JZ, JC, OUT, NOP, HLT |

## Code and tests

- **cpu.js** contains the two-pass assembler, state and clock logic.
- **ui.js** handles the controls, memory display and trace.
- **index.html** defines the layout and styling.
- **test.js** runs with `node test.js` and checks 393,216 ALU cases, four demos, invalid programs and the RAM boundary.

## Deploy

Import this repository into Vercel as a static project. Use the repository root, the Other preset, no build command and the root as the output directory.

## Walkthrough

### Where does 8 go after 5 + 3?

The CPU saves 8 to RAM address 16, clears register A, then reads the byte back. The output proves the value survived.

![addition simulator state](addition.png)

### 01   Fetch the instruction

The program counter starts at 0. The CPU copies the first instruction, 0x0105, into IR and advances the counter to 1.

![fetch simulator state](fetch.png)

### 02   Decode the two bytes

The high byte 01 selects LDA. The low byte 05 gives the value to load. Register A still holds zero.

![decode simulator state](decode.png)

### 03   Write to register A

A now holds 5, shown as 00000101 in binary. Two more instructions load 3 into B and add the registers.

![execute simulator state](execute.png)

### What stops the countdown?

Each subtraction reduces A by one. When A reaches zero, JZ takes the branch and the last OUT prints 0.

![countdown simulator state](countdown.png)

### Why does 255 + 1 print 0?

The sum needs nine bits. A keeps the low eight bits, all zeros. The carry and zero flags both turn on.

![carry simulator state](carry.png)

### Keep four bits, then flip eight

AND with 00001111 keeps the low four bits of 11001100. The first output is 12. NOT flips all eight bits and prints 243.

![mask simulator state](mask.png)

