-- 0006: Fiyatsız ("Teklif isteyin") ilanlar yayında olabilir.
-- Sepete eklenemezler: create_order fiyatı boş ilanı zaten reddediyor ("Sepetteki bir ürün artık satışta değil").
alter table listings drop constraint if exists active_needs_price;
