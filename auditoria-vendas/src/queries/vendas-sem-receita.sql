/* =====================================================================
   Deteção de VENDAS ERRADAS DE ESPECIALIDADE (sem receita)
   ---------------------------------------------------------------------
   Objetivo: listar as linhas de venda do dia anterior em que foi
   dispensado um medicamento de ESPECIALIDADE FARMACÊUTICA sujeito a
   receita médica (MSRM) SEM que exista uma receita associada à venda.

   IMPORTANTE — ADAPTAR AO ESQUEMA REAL DA BASE "FDIGITALCARE":
   Os nomes de tabelas/colunas abaixo são uma APROXIMAÇÃO comum em
   software de farmácia. Confirma-os no teu esquema e ajusta:
     - Vendas        -> cabeçalho da venda (data, nº, operador)
     - VendasLinhas  -> linhas/itens da venda
     - Produtos      -> ficheiro do produto (CNP, designação, tipo)
   Pontos a validar:
     1. Como é classificado um produto como "especialidade / MSRM"
        (ex.: coluna TipoProduto, Generico, SujeitoReceita, Grupo...).
     2. Como se sabe que a venda tem receita associada
        (ex.: NumReceita preenchido, ou existência em tabela Receitas).
   ===================================================================== */

SET NOCOUNT ON;

DECLARE @inicio DATETIME = CAST(CAST(DATEADD(DAY, -1, GETDATE()) AS DATE) AS DATETIME);
DECLARE @fim    DATETIME = CAST(CAST(GETDATE() AS DATE) AS DATETIME);

SELECT
    v.NumVenda          AS num_venda,
    v.DataVenda         AS data_venda,
    v.Operador          AS operador,
    p.CNP               AS cnp,
    p.Designacao        AS produto,
    vl.Quantidade       AS quantidade,
    vl.PrecoUnitario    AS preco_unitario,
    vl.PrecoTotal       AS preco_total,
    vl.NumReceita       AS num_receita
FROM dbo.VendasLinhas AS vl
INNER JOIN dbo.Vendas   AS v ON v.NumVenda  = vl.NumVenda
INNER JOIN dbo.Produtos AS p ON p.CodProduto = vl.CodProduto
WHERE
    v.DataVenda >= @inicio
    AND v.DataVenda < @fim
    -- Produto é especialidade farmacêutica sujeita a receita médica (MSRM):
    AND p.SujeitoReceita = 1
    -- ...mas a venda foi feita SEM receita associada:
    AND (
        vl.NumReceita IS NULL
        OR LTRIM(RTRIM(vl.NumReceita)) = ''
    )
ORDER BY
    v.DataVenda,
    v.NumVenda;
