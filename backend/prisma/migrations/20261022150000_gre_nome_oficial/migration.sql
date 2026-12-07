-- Padroniza o nome das GREs das escolas: "GRE Parnaíba" -> "01ª GRE - Parnaíba" (ordem oficial das 21 GREs).
-- Valores que não estão na lista (texto livre de importações antigas) ficam como estão.
UPDATE "School" SET "gre" = CASE "gre"
  WHEN 'GRE Parnaíba' THEN '01ª GRE - Parnaíba'
  WHEN 'GRE Barras' THEN '02ª GRE - Barras'
  WHEN 'GRE Piripiri' THEN '03ª GRE - Piripiri'
  WHEN 'GRE Teresina Centro Norte' THEN '04ª GRE - Teresina Norte'
  WHEN 'GRE Campo Maior' THEN '05ª GRE - Campo Maior'
  WHEN 'GRE Regeneração' THEN '06ª GRE - Regeneração'
  WHEN 'GRE Valença' THEN '07ª GRE - Valença'
  WHEN 'GRE Oeiras' THEN '08ª GRE - Oeiras'
  WHEN 'GRE Picos' THEN '09ª GRE - Picos'
  WHEN 'GRE Floriano' THEN '10ª GRE - Floriano'
  WHEN 'GRE Uruçuí' THEN '11ª GRE - Uruçuí'
  WHEN 'GRE São João do Piauí' THEN '12ª GRE - São João do Piauí'
  WHEN 'GRE São Raimundo Nonato' THEN '13ª GRE - São Raimundo Nonato'
  WHEN 'GRE Bom Jesus' THEN '14ª GRE - Bom Jesus'
  WHEN 'GRE Corrente' THEN '15ª GRE - Corrente'
  WHEN 'GRE Fronteiras' THEN '16ª GRE - Fronteiras'
  WHEN 'GRE Paulistana' THEN '17ª GRE - Paulistana'
  WHEN 'GRE Grande Teresina' THEN '18ª GRE - Grande Teresina'
  WHEN 'GRE Teresina Sul' THEN '19ª GRE - Teresina Sul'
  WHEN 'GRE Teresina Leste' THEN '20ª GRE - Teresina Leste'
  WHEN 'GRE Teresina Sudeste' THEN '21ª GRE - Teresina Sudeste'
  WHEN 'GRE Teresina Norte' THEN '04ª GRE - Teresina Norte'
  ELSE "gre"
END
WHERE "gre" IN ('GRE Parnaíba', 'GRE Barras', 'GRE Piripiri', 'GRE Teresina Centro Norte', 'GRE Campo Maior', 'GRE Regeneração', 'GRE Valença', 'GRE Oeiras', 'GRE Picos', 'GRE Floriano', 'GRE Uruçuí', 'GRE São João do Piauí', 'GRE São Raimundo Nonato', 'GRE Bom Jesus', 'GRE Corrente', 'GRE Fronteiras', 'GRE Paulistana', 'GRE Grande Teresina', 'GRE Teresina Sul', 'GRE Teresina Leste', 'GRE Teresina Sudeste', 'GRE Teresina Norte');
