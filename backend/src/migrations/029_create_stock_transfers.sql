-- Stock Transfer Table (untuk track transfer items antar lokasi/tabel)
CREATE TABLE IF NOT EXISTS stock_transfers (
  id              UUID                   NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  store_id        UUID                   NOT NULL,
  product_id      UUID                   NOT NULL,
  variant_id      UUID,
  quantity        INTEGER                NOT NULL,
  from_location   VARCHAR(100)           NOT NULL,  -- meja, gudang, etc
  to_location     VARCHAR(100)           NOT NULL,
  reason          TEXT,                              -- transfer reason
  created_by      UUID,
  created_at      TIMESTAMP              NOT NULL DEFAULT CURRENT_TIMESTAMP,
  
  CONSTRAINT fk_st_store
    FOREIGN KEY (store_id) REFERENCES stores(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
    
  CONSTRAINT fk_st_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
    
  CONSTRAINT fk_st_variant
    FOREIGN KEY (variant_id) REFERENCES product_variants(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
    
  CONSTRAINT fk_st_created_by
    FOREIGN KEY (created_by) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
);

CREATE INDEX idx_st_store ON stock_transfers(store_id);
CREATE INDEX idx_st_product ON stock_transfers(product_id);
CREATE INDEX idx_st_created_at ON stock_transfers(created_at);
CREATE INDEX idx_st_location ON stock_transfers(from_location, to_location);
