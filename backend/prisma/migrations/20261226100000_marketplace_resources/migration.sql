CREATE TABLE "parts" (
    "owner_user_id" UUID NOT NULL,
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "status" VARCHAR(64) NOT NULL,
    "manufacturer" VARCHAR(255),
    "owner" VARCHAR(120) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updated" VARCHAR(64) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "parts_pkey" PRIMARY KEY ("owner_user_id", "id"),
    CONSTRAINT "parts_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "parts_owner_user_id_sort_order_idx" ON "parts"("owner_user_id", "sort_order");

CREATE TABLE "marketplace_suppliers" (
    "owner_user_id" UUID NOT NULL,
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "status" VARCHAR(64) NOT NULL,
    "location" VARCHAR(255),
    "owner" VARCHAR(120) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updated" VARCHAR(64) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "marketplace_suppliers_pkey" PRIMARY KEY ("owner_user_id", "id"),
    CONSTRAINT "marketplace_suppliers_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "marketplace_suppliers_owner_user_id_sort_order_idx" ON "marketplace_suppliers"("owner_user_id", "sort_order");

CREATE TABLE "inventory_items" (
    "owner_user_id" UUID NOT NULL,
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "status" VARCHAR(64) NOT NULL,
    "owner" VARCHAR(120) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updated" VARCHAR(64) NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "inventory_items_pkey" PRIMARY KEY ("owner_user_id", "id"),
    CONSTRAINT "inventory_items_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "inventory_items_owner_user_id_sort_order_idx" ON "inventory_items"("owner_user_id", "sort_order");

CREATE TABLE "rfqs" (
    "owner_user_id" UUID NOT NULL,
    "id" VARCHAR(64) NOT NULL,
    "name" VARCHAR(255) NOT NULL,
    "status" VARCHAR(64) NOT NULL,
    "owner" VARCHAR(120) NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "updated" VARCHAR(64) NOT NULL,
    "part_number" VARCHAR(120),
    "quantity" INTEGER,
    "due_date" VARCHAR(64),
    "notes" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "rfqs_pkey" PRIMARY KEY ("owner_user_id", "id"),
    CONSTRAINT "rfqs_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "rfqs_owner_user_id_sort_order_idx" ON "rfqs"("owner_user_id", "sort_order");

CREATE TABLE "marketplace_seeds" (
    "owner_user_id" UUID NOT NULL,
    "resource" VARCHAR(32) NOT NULL,
    "initialized_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "marketplace_seeds_pkey" PRIMARY KEY ("owner_user_id", "resource"),
    CONSTRAINT "marketplace_seeds_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
