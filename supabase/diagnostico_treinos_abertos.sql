-- Diagnóstico: lista todos os treinos NÃO finalizados, do mais antigo pro mais novo.
-- Rode isso primeiro, só para leitura, antes do script de correção.

select id, data, finalizado
from treinos
where finalizado = false
order by data asc;
