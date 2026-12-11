# HMS front-office database — schema diagram

MySQL 8 · 15 tables · source of truth: `api/prisma/schema.prisma` · SQL: `api/database/schema.sql`

```mermaid
erDiagram
    departments ||--o{ doctors : "has"
    departments ||--o{ op_visits : "visit department"
    doctors ||--o{ op_visits : "consultant"
    doctors ||--o{ op_visit_fees : "earned by"
    doctors ||--o{ ip_admissions : "admitting doctor"
    doctors ||--o{ appointments : "with"
    doctors ||--o{ follow_ups : "advised by"

    patients ||--o{ patient_addresses : "communication / permanent"
    patients ||--o{ op_visits : "visits"
    patients ||--o{ ip_admissions : "admissions"
    patients ||--o{ appointments : "books"
    patients ||--o{ counselling_sessions : "attends"
    patients ||--o{ follow_ups : "is due"

    op_visits ||--o{ op_visit_fees : "fee lines"

    wards ||--o{ rooms : "contains"
    rooms ||--o{ beds : "contains"
    beds ||--o{ ip_admissions : "occupied by"
    ip_admissions ||--o{ bed_transfers : "moves"
    beds ||--o{ bed_transfers : "from bed"
    beds ||--o{ bed_transfers : "to bed"

    follow_ups ||--o{ appointments : "scheduled as"

    patients {
        char36 id PK
        varchar patient_no "P26000045"
        varchar first_name
        varchar last_name
        date date_of_birth
        smallint age_years
        varchar gender
        varchar mobile
        varchar blood_group
        mediumtext photo
        bool same_address
        datetime created_at
    }
    patient_addresses {
        char36 id PK
        char36 patient_id FK
        enum type "COMMUNICATION | PERMANENT"
        varchar line
        varchar city
        char6 pincode
        varchar state
    }
    departments {
        char36 id PK
        varchar code
        varchar name
    }
    doctors {
        char36 id PK
        varchar code
        varchar name
        char36 department_id FK
    }
    op_visits {
        char36 id PK
        varchar visit_no "OP20260001 / V26000054"
        int token_no "per visit_date"
        date visit_date
        char36 patient_id FK
        char36 consultant_id FK
        char36 department_id FK
        enum status "WAITING | IN_CONSULTING | COMPLETED | CANCELLED"
        decimal lab_bill
        decimal service_bill
        enum bill_status "PENDING | PARTIAL | PAID"
        enum source "FRONT_DESK | REGISTRATION"
    }
    op_visit_fees {
        char36 id PK
        char36 op_visit_id FK
        varchar item
        decimal amount
        varchar payment_mode
        char36 earned_doctor_id FK
        decimal earned_amount
    }
    wards {
        char36 id PK
        varchar code "GW | PW | ICU"
        varchar name
        varchar type
        decimal tariff
    }
    rooms {
        char36 id PK
        char36 ward_id FK
        varchar code "G-101"
    }
    beds {
        char36 id PK
        varchar code "GW-01"
        varchar label "B1"
        char36 room_id FK
    }
    ip_admissions {
        char36 id PK
        varchar admission_no "IP2600101"
        varchar visit_no
        char36 patient_id FK
        char36 doctor_id FK
        char36 bed_id FK
        datetime admitted_at
        enum status "ADMITTED | CRITICAL | DISCHARGED | CANCELLED"
        text discharge_summary
        datetime discharged_at
        datetime intimation_at
    }
    bed_transfers {
        char36 id PK
        char36 admission_id FK
        char36 from_bed_id FK
        char36 to_bed_id FK
        datetime transferred_at
    }
    appointments {
        char36 id PK
        varchar appointment_no "APT2602001"
        char36 patient_id FK
        char36 doctor_id FK
        datetime slot_at
        enum status "BOOKED | CHECKED_IN | RESCHEDULED | CANCELLED"
        char36 follow_up_id FK
    }
    counselling_sessions {
        char36 id PK
        varchar session_no
        char36 patient_id FK
        enum session_type "PRE | POST | FOLLOW_UP"
        datetime session_at
        text notes
        varchar counsellor
    }
    follow_ups {
        char36 id PK
        char36 patient_id FK
        char36 doctor_id FK
        date due_date
        varchar from_visit_no
        enum status "PENDING | SCHEDULED | CLOSED"
    }
    number_sequences {
        varchar key PK "PATIENT:26, TOKEN:2026-10-26"
        int value
    }
```

## How the data flows

```mermaid
flowchart LR
    REG[Patient Registration / Quick Registration] -->|creates| P[(patients + patient_addresses)]
    REG -->|"OP visit ticked"| OP[(op_visits)]
    OPF[New OP Registration] -->|token + visit no| OP
    OPF --> FEE[(op_visit_fees)]
    Q[Token & Queue Management] -->|status updates| OP
    IPF[New IP Admission] -->|vacant bed only| IP[(ip_admissions)]
    WARD[Ward Management / IP list] -->|transfer| BT[(bed_transfers)]
    WARD -->|discharge / cancel| IP
    BT --> IP
    FU[(follow_ups)] -->|Schedule| APF[Book Appointment]
    APF --> AP[(appointments)]
    AP -->|marks scheduled| FU
    CS[Add Counselling Session] --> CR[(counselling_sessions)]
    SEQ[(number_sequences)] -.->|P/OP/IP/APT numbers, daily tokens| OP & IP & AP & P & CR
```

## Notes

- **Keys only:** each table has a UUID primary key plus foreign keys. There are no secondary or unique indexes.
  MySQL still creates an index on every foreign-key column automatically; that cannot be turned off while the foreign key exists.
- **Display numbers** (`patient_no`, `visit_no`, `admission_no`, `appointment_no`, `session_no`) are not unique-constrained.
  They come from `number_sequences`, which hands out each value once inside the saving transaction.
- **Business rules in code:** "one active admission per bed and per patient", "no double-booked doctor slot" and
  "one live appointment per follow-up" are checked by the BusinessServices inside transactions.
- **Times:** `slot_at`, `admitted_at` and `session_at` are hospital wall-clock times (`DATETIME`, no time zone);
  `created_at`-style columns are audit timestamps.
- **Adding indexes later:** when data grows, add `@@index`/`@unique` back in `prisma/schema.prisma` and create a migration
  with `pnpm db:migration`.
