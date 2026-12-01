-- =============================================================
-- GoldInvest - Novi brend: Heimerle + Meule (Pforzheim, Nemačka)
-- Migration: 20261201000001_add_heimerle_meule
--
-- Pločice: 2g, 5g, 10g, 20g | Poluge: 50g, 100g
-- Slike se dodaju naknadno (images = '{}' -> sajt prikazuje fallback).
-- Cene idu preko baznih pricing_tiers (brand = NULL); brend-specifične
-- marže se po potrebi dodaju kroz /admin/cene.
-- Idempotentno (ON CONFLICT DO NOTHING) jer je primenjeno i direktno.
-- =============================================================

INSERT INTO products (slug, name, category, brand, refinery, origin, is_active) VALUES
  ('heimerle-meule-zlatna-plocica', 'Heimerle + Meule zlatna pločica', 'plocica', 'Heimerle + Meule', 'Heimerle + Meule GmbH', 'Nemačka', true),
  ('heimerle-meule-zlatna-poluga',  'Heimerle + Meule zlatna poluga',  'poluga',  'Heimerle + Meule', 'Heimerle + Meule GmbH', 'Nemačka', true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO product_variants (product_id, slug, name, weight_g, purity, sku, stock_qty, availability, images, sort_order, is_active, description)
SELECT p.id, v.slug, v.name, v.weight_g, 9999, v.sku, 0, 'in_stock', '{}', v.sort_order, true, v.description
FROM (VALUES
  ('heimerle-meule-zlatna-plocica', 'heimerle-meule-2g-zlatna-plocica',  'Heimerle + Meule zlatna pločica 2g',  2.0000,  'HM-002G', 1,
   'Heimerle + Meule zlatna pločica od 2 grama pristupačan je način da postepeno gradite zalihu čistog nemačkog zlata finoće 999,9 (24 karata), uz punu fleksibilnost pri kasnijoj prodaji. Rafinerija iz Pforzheima, osnovana 1845. godine, jedna je od najstarijih u Nemačkoj i nalazi se na LBMA Good Delivery listi, što ovu pločicu čini lako utrživom i priznatom bilo gde u svetu. Svaka pločica dolazi u originalnom zaštitnom pakovanju sa sertifikatom autentičnosti i serijskim brojem.'),
  ('heimerle-meule-zlatna-plocica', 'heimerle-meule-5g-zlatna-plocica',  'Heimerle + Meule zlatna pločica 5g',  5.0000,  'HM-005G', 2,
   'Heimerle + Meule zlatna pločica od 5 grama nudi dobar balans između cene po gramu i visoke likvidnosti, uz čisto nemačko zlato finoće 999,9 (24 karata). Iza nje stoji rafinerija iz Pforzheima sa tradicijom od 1845. godine i LBMA Good Delivery statusom, garancijom kvaliteta koju prepoznaju dileri i banke širom sveta. Svaka pločica dolazi u originalnom zaštitnom pakovanju sa sertifikatom autentičnosti i serijskim brojem.'),
  ('heimerle-meule-zlatna-plocica', 'heimerle-meule-10g-zlatna-plocica', 'Heimerle + Meule zlatna pločica 10g', 10.0000, 'HM-010G', 3,
   'Heimerle + Meule zlatna pločica od 10 grama jedan je od najtraženijih formata za stabilno i dugoročno čuvanje vrednosti u čistom nemačkom zlatu finoće 999,9 (24 karata). Rafinerija iz Pforzheima, aktivna od 1845. godine i članica LBMA Good Delivery liste, garantuje tačnu masu i finoću svake pločice. Pločica dolazi u originalnom zaštitnom pakovanju sa sertifikatom autentičnosti i serijskim brojem.'),
  ('heimerle-meule-zlatna-plocica', 'heimerle-meule-20g-zlatna-plocica', 'Heimerle + Meule zlatna pločica 20g', 20.0000, 'HM-020G', 4,
   'Heimerle + Meule zlatna pločica od 20 grama ozbiljniji je korak u investiranju jer omogućava efikasno ukrupnjavanje kapitala kroz čisto nemačko zlato finoće 999,9 (24 karata), uz povoljniju cenu po gramu od manjih formata. Rafinerija iz Pforzheima sa tradicijom od 1845. godine nalazi se na LBMA Good Delivery listi, pa je pločica lako utrživa bilo gde u svetu. Dolazi u originalnom zaštitnom pakovanju sa sertifikatom autentičnosti i serijskim brojem.'),
  ('heimerle-meule-zlatna-poluga',  'heimerle-meule-50g-zlatna-poluga',  'Heimerle + Meule zlatna poluga 50g',   50.0000,  'HM-050G', 1,
   'Heimerle + Meule zlatna poluga od 50 grama ulaz je u svet pravih investicionih poluga, sa znatno povoljnijom cenom po gramu od manjih formata, u čistom nemačkom zlatu finoće 999,9 (24 karata). Rafinerija iz Pforzheima, osnovana 1845. godine, nalazi se na LBMA Good Delivery listi, što polugu čini priznatom i lako utrživom na svim tržištima. Poluga dolazi u originalnom zaštitnom pakovanju sa sertifikatom autentičnosti i serijskim brojem.'),
  ('heimerle-meule-zlatna-poluga',  'heimerle-meule-100g-zlatna-poluga', 'Heimerle + Meule zlatna poluga 100g',  100.0000, 'HM-100G', 2,
   'Heimerle + Meule zlatna poluga od 100 grama odličan je izbor za investitore koji žele nisku premiju i maksimalnu efikasnost kapitala, u čistom nemačkom zlatu finoće 999,9 (24 karata). Rafinerija iz Pforzheima, osnovana 1845. godine, jedna je od najstarijih u Nemačkoj i nalazi se na LBMA Good Delivery listi, što polugu čini priznatom i lako utrživom na svim tržištima. Poluga dolazi u originalnom zaštitnom pakovanju sa sertifikatom autentičnosti i serijskim brojem.')
) AS v(product_slug, slug, name, weight_g, sku, sort_order, description)
JOIN products p ON p.slug = v.product_slug
ON CONFLICT (slug) DO NOTHING;
