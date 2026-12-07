#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
GERADOR DOS DADOS FICTÍCIOS DESTE PROJETO DE DEMONSTRAÇÃO.

*** TODOS OS DADOS GERADOS AQUI SÃO INVENTADOS. ***
Nenhuma pessoa, escola, e-mail, telefone, processo ou número é real. Os nomes saem de um sorteio
(nome + sobrenome) e qualquer semelhança com pessoas ou escolas reais é mera coincidência.
Só a geografia (nomes de municípios e coordenadas aproximadas do centro deles) é pública.

Uso (dentro da pasta backend/prisma/data):   python3 gerar_dados_ficticios.py
O resultado é sempre o mesmo (semente fixa), então os JSON podem ser versionados.
"""
import json, random, os, datetime as dt

R = random.Random(20260101)
AQUI = os.path.dirname(os.path.abspath(__file__))
FICTICIO = "DADO FICTÍCIO"

# Municípios (nome + coordenadas aproximadas do centro) agrupados por GRE. Informação geográfica pública.
GEO = {"01ª GRE - Parnaíba": [["Parnaiba", -2.91, -41.777], ["Bom Princípio", -3.191, -41.638], ["Buriti Dos Lopes", -3.184, -41.89], ["Cajueiro Da Praia", -2.932, -41.341], ["Caraúbas", -3.478, -41.841], ["Caxingó", -3.419, -41.892], ["Cocal", -3.464, -41.555], ["Cocal Dos Alves", -3.614, -41.46], ["Ilha Grande", -2.852, -41.817], ["Luís Correia", -2.997, -41.566], ["Murici Dos Portelas", -3.324, -42.09], ["Parnaíba", -3.224, -41.85]], "02ª GRE - Barras": [["Barras", -4.206, -42.29], ["Batalha", -4.026, -42.075], ["Cabeceiras Do Piauí", -4.474, -42.31], ["Campo Largo Do Piauí", -3.811, -42.629], ["Esperantina", -3.869, -42.183], ["Joaquim Pires", -3.509, -42.19], ["Joca Marques", -3.495, -42.434], ["Luzilândia", -3.463, -42.369], ["Madeiro", -3.484, -42.499], ["Matias Olímpio", -3.716, -42.554], ["Morro Do Chapéu", -3.747, -42.308], ["Nossa Senhora Dos Remédios", -4.022, -42.604], ["Porto", -3.888, -42.712], ["São João Do Arraial", -3.827, -42.452]], "03ª GRE - Piripiri": [["Piripiri", -4.469, -41.788], ["Brasileira", -4.131, -41.783], ["Domingos Mourão", -4.255, -41.274], ["Lagoa De São Francisco", -4.395, -41.607], ["Milton Brandão", -4.717, -41.457], ["Pedro Ii", -4.409, -41.462], ["Piracuruca", -3.925, -41.711], ["São João Da Fronteira", -3.938, -41.257], ["São José Do Divino", -3.814, -41.835]], "04ª GRE - Teresina Norte": [["Teresina", -5.233, -42.757]], "05ª GRE - Campo Maior": [["Campo Maior", -4.998, -42.166], ["Assunção Do Piauí", -5.86, -41.053], ["Boa Hora", -4.401, -42.123], ["Boqueirão Do Piauí", -4.484, -42.114], ["Buriti Dos Montes", -5.317, -41.097], ["Capitão De Campos", -4.482, -41.989], ["Castelo Do Piauí", -5.322, -41.551], ["Cocal De Telha", -4.553, -41.967], ["Jatobá Do Piauí", -4.767, -41.819], ["Juazeiro Do Piauí", -5.171, -41.704], ["Nossa Senhora Do Nazaré", -4.638, -42.17], ["São João Da Serra", -5.516, -41.895], ["São Miguel Do Tapuio", -5.505, -41.325], ["Sigefredo Pacheco", -4.911, -41.73]], "06ª GRE - Regeneração": [["Regeneração", -6.23, -42.685], ["Agricolândia", -5.797, -42.661], ["Água Branca", -5.893, -42.635], ["Amarante", -6.372, -42.727], ["Angical Do Piauí", -6.076, -42.738], ["Barro Duro", -5.816, -42.512], ["Hugo Napoleão", -5.99, -42.558], ["Jardim Do Mulato", -6.1, -42.63], ["Lagoinha Do Piauí", -5.842, -42.623], ["Miguel Leão", -5.68, -42.738], ["Olho D'Água Do Piauí", -5.836, -42.578], ["Palmeirais", -6.116, -42.472], ["Passagem Franca Do Piauí", -5.858, -42.439], ["Santo Antonio Dos Milagres", -6.234, -42.687], ["São Gonçalo Do Piauí", -5.998, -42.703], ["São Pedro Do Piauí", -5.921, -42.724]], "07ª GRE - Valença": [["Valença Do Piauí", -6.402, -41.74], ["Aroazes", -6.11, -41.854], ["Barra D'Alcântara", -6.522, -42.11], ["Elesbão Veloso", -6.204, -42.135], ["Francinópolis", -6.394, -42.265], ["Inhuma", -6.669, -41.708], ["Lagoa Do Sítio", -6.516, -41.575], ["Ipiranga Do Piauí", -6.823, -41.74], ["Novo Oriente Do Piauí", -6.451, -41.927], ["Pimenteiras", -6.238, -41.42], ["Prata Do Piauí", -5.666, -42.204], ["Santa Cruz Dos Milagres", -5.802, -41.955], ["São Félix Do Piauí", -5.934, -42.113], ["São Miguel Da Baixa Grande", -5.867, -42.184], ["Várzea Grande", -6.546, -42.244]], "08ª GRE - Oeiras": [["Oeiras", -7.013, -42.129], ["Cajazeiras Do Piauí", -6.788, -42.377], ["Campinas Do Piauí", -7.66, -41.881], ["Colônia Do Piauí", -7.227, -42.178], ["Floresta Do Piauí", -7.463, -41.8], ["Santa Cruz Do Piauí", -7.167, -41.765], ["Santa Rosa Do Piauí", -6.798, -42.28], ["Santo Inácio Do Piauí", -7.422, -41.917], ["São João Da Varjota", -6.923, -41.87], ["São Miguel Do Fidalgo", -7.584, -42.369], ["Tanque Do Piauí", -6.599, -42.283]], "09ª GRE - Picos": [["Picos", -7.077, -41.502], ["Aroeiras Do Itaim", -7.282, -41.56], ["Bocaina", -6.945, -41.324], ["Dom Expedito Lopes", -6.958, -41.646], ["Geminiano", -7.157, -41.362], ["Itainópolis", -7.393, -41.455], ["Jaicós", -7.36, -41.141], ["Paquetá", -7.103, -41.701], ["Santana Do Piauí", -6.946, -41.508], ["Santo Antônio De Lisboa", -6.982, -41.231], ["São João Da Canabrava", -6.815, -41.345], ["São José Do Piauí", -6.87, -41.475], ["São Luis Do Piauí", -6.824, -41.321], ["Sussuapara", -7.033, -41.406], ["Vera Mendes", -7.033, -41.406], ["Wall Ferraz", -7.235, -41.908]], "10ª GRE - Floriano": [["Floriano", -6.792, -42.949], ["Arraial", -6.656, -42.536], ["Canavieira", -7.691, -43.719], ["Flores Do Piauí", -7.795, -42.925], ["Francisco Ayres", -6.623, -42.693], ["Guadalupe", -6.803, -43.572], ["Itaueira", -7.601, -43.026], ["Jerumenha", -7.09, -43.51], ["Nazaré Do Piauí", -6.974, -42.675], ["Pavussu", -7.966, -43.224], ["Rio Grande Do Piauí", -7.777, -43.137], ["São Francisco Do Piauí", -7.247, -42.544], ["São José Do Peixe", -7.494, -42.565]], "11ª GRE - Uruçuí": [["Uruçuí", -7.233, -44.557], ["Antônio Almeida", -7.219, -44.196], ["Baixa Grande Do Ribeiro", -7.856, -45.21], ["Bertolínia", -7.63, -43.956], ["Landri Sales", -7.265, -43.933], ["Marcos Parente", -7.121, -43.893], ["Porto Alegre Do Piauí", -6.976, -44.194], ["Ribeiro Gonçalves", -7.562, -45.248], ["Sebastião Leal", -7.565, -44.064]], "12ª GRE - São João do Piauí": [["Bela Vista Do Piauí", -7.967, -41.871], ["Brejo Do Piauí", -8.207, -42.839], ["Campo Alegre Do Fidalgo", -8.207, -42.839], ["Canto Do Buriti", -8.091, -42.958], ["Capitão Gervásio Oliveira", -8.493, -41.816], ["Isaías Coelho", -7.736, -41.67], ["João Costa", -8.493, -42.418], ["Lagoa Do Barro Do Piauí", -8.484, -41.531], ["Nova Santa Rita", -8.076, -42.046], ["Paes Landim", -7.801, -42.252], ["Pajeú Do Piauí", -7.856, -42.822], ["Pedro Laurentino", -8.065, -42.293], ["Ribeira Do Piauí", -7.69, -42.715], ["São João Do Piauí", -8.322, -42.285], ["Simplício Mendes", -7.864, -41.94], ["Socorro Do Piauí", -7.864, -42.502]], "13ª GRE - São Raimundo Nonato": [["São Raimundo Nonato", -8.233, -42.593], ["Anisio De Abreu", -9.19, -43.047], ["Bonfim Do Piauí", -9.167, -42.876], ["Caracol", -9.282, -43.334], ["Coronel José Dias", -8.822, -42.484], ["Dirceu Arcoverde", -9.341, -42.439], ["Dom Inocêncio", -9.008, -41.968], ["Fartura Do Piauí", -9.476, -42.787], ["Guaribas", -9.393, -43.689], ["Jurema", -9.22, -43.126], ["São Braz Do Piauí", -9.065, -42.999], ["São Lourenço Do Piauí", -9.166, -42.546], ["Tamboril Do Piauí", -8.396, -42.909], ["Várzea Branca", -9.238, -42.979]], "14ª GRE - Bom Jesus": [["Alvorada Do Gurguéia", -8.443, -43.862], ["Bom Jesus", -8.779, -44.041], ["Colônia Do Gurguéia", -8.182, -43.793], ["Cristino Castro", -8.806, -44.207], ["Currais", -9.012, -44.399], ["Eliseu Martins", -8.107, -43.652], ["Manoel Emídio", -8.007, -43.874], ["Palmeira Do Piauí", -8.727, -44.235], ["Redenção Do Gurguéia", -7.857, -44.004], ["Santa Luz", -8.949, -44.131]], "15ª GRE - Corrente": [["Avelino Lopes", -10.135, -43.947], ["Barreiras Do Piauí", -9.926, -45.476], ["Corrente", -10.058, -44.826], ["Cristalândia Do Piauí", -10.649, -45.184], ["Curimatá", -10.036, -44.305], ["Gilbués", -9.831, -45.339], ["Júlio Borges", -10.327, -44.242], ["Monte Alegre Do Piauí", -9.988, -45.238], ["Morro Cabeça No Tempo", -9.722, -43.899], ["Parnaguá", -10.226, -44.639], ["Riacho Frio", -10.125, -44.947], ["São Gonçalo Do Gurguéia", -10.023, -45.304], ["Sebastião Barros", -10.818, -44.834]], "16ª GRE - Fronteiras": [["Alagoinha Do Piauí", -7.01, -40.937], ["Alegrete Do Piauí", -7.243, -40.857], ["Belém Do Piauí", -7.374, -40.967], ["Caldeirão Grande Do Piauí", -7.333, -40.645], ["Campo Grande Do Piauí", -7.129, -41.056], ["Francisco Macedo", -7.332, -40.791], ["Francisco Santos", -6.996, -41.137], ["Fronteiras", -7.088, -40.607], ["Marcolândia", -7.439, -40.66], ["Monsenhor Hipólito", -7.0, -41.027], ["Padre Marcos", -7.355, -40.907], ["Pio Ix", -6.836, -40.613], ["São Julião", -7.085, -40.833], ["Simões", -7.522, -40.982], ["Vila Nova Do Piauí", -7.143, -40.939]], "17ª GRE - Paulistana": [["Acauã", -8.22, -41.078], ["Betânia Do Piauí", -8.152, -40.798], ["Caridade Do Piauí", -7.729, -40.988], ["Conceição Do Canindé", -7.877, -41.595], ["Curral Novo Do Piauí", -7.832, -40.9], ["Jacobina Do Piauí", -7.931, -41.201], ["Massapê Do Piauí", -7.464, -41.126], ["Patos Do Piauí", -7.699, -41.299], ["Paulistana", -8.117, -41.108], ["Queimada Nova", -8.588, -41.417], ["São Francisco De Assis Do Piauí", -8.234, -41.684]], "18ª GRE - Grande Teresina": [["Alto Longá", -5.255, -42.212], ["Altos", -5.216, -42.428], ["Beneditinos", -5.402, -42.469], ["Coivaras", -5.088, -42.202], ["Curralinhos", -5.617, -42.832], ["Demerval Lobão", -5.358, -42.677], ["José De Freitas", -4.783, -42.555], ["Lagoa Alegre", -4.52, -42.622], ["Lagoa Do Piauí", -5.432, -42.639], ["Miguel Alves", -4.182, -42.84], ["Monsenhor Gil", -5.564, -42.611], ["Nazária", -5.353, -42.821], ["Novo Santo Antônio", -5.288, -42.934], ["Pau D'Arco Do Piauí", -5.253, -42.389], ["União", -4.592, -42.862]], "19ª GRE - Teresina Sul": [["Teresina", -5.189, -42.77]], "20ª GRE - Teresina Leste": [["Teresina", -5.15, -42.731]], "21ª GRE - Teresina Sudeste": [["Teresina", -5.109, -42.753]]}

# Textos genéricos de critérios de correção de redação (um por faixa de nota, de pior para melhor).
RUB = {"1": ["Estrutura sintática boa e poucos desvios", "Estrutura sintática regular e alguns desvios", "Estrutura sintática deficitária ou muitos desvios", "Estrutura sintática excelente e no máximo dois desvios", "Estrutura sintática deficitária e muitos desvios"], "2": ["Uso produtivo do repertório sociocultural", "Uso superficial do repertório sociocultural e apresenta as 3 partes do texto", "Repertório pessoal e/ou baseado nos textos motivadores", "Tangência ao tema não apresenta parte do texto (proposição, argumentação ou conclusão)", "Cópias dos textos motivadores e/ou apresenta apenas 2 partes do texto (proposição, argumentação ou conclusão) ou apresenta as 3 partes do texto, porém são todas embrionárias"], "3": ["Organizado (projeto de texto com poucas falhas) e informações, fatos e opiniões desenvolvidos de forma consistente com poucas falhas - INDÍCIOS DE AUTORIA", "Pouco organizado (projeto de texto com falhas) e informações, fatos e opiniões desenvolvidos de forma limitada", "Bem organizado (projeto de texto estratégico com raras falhas) E informações, fatos e opiniões desenvolvidos de forma consistente com raras falhas - AUTORIA", "Desorganizado (sem projeto de texto) e/ou contraditório e informações, fatos e opiniões desenvolvidos de forma muito limitada", "Tangente ao tema e incoerente"], "4": ["Repertório coesivo pouco diversificado: ausência de recurso(s) coesivo(s) em poucos momentos e/ou poucas repetições e poucas inadequações", "Repertório coesivo bastante diversificado: ausência de recurso(s) coesivo(s) em raros momentos e/ou raras repetições e não há inadequações", "Repertório coesivo pouco diversificado: ausência de recurso(s) coesivo(s) em alguns momentos e/ou algumas repetições e alguma inadequação", "Repertório coesivo limitado: ausência de recurso(s) coesivo(s) em muitos momentos e/ou muitas repetições e muitas inadequações. Textos em forma de monobloco não excederão este nível", "Palavras e períodos justapostos e desconexos ao longo de todo o texto, o que demonstra ausência de articulação"], "5": ["3 dos elementos válidos + detalhamento ou 4 elementos válidos", "3 dos elementos válidos", "4 elementos válidos + detalhamento", "2 dos elementos válidos , estruturas condicionadas com 2 ou mais elementos válidos", "Ausência de proposta ou proposta de intervenção não relacionada sequer ao assunto"]}

NOMES = ["Ana", "Beatriz", "Carlos", "Daniela", "Eduardo", "Fernanda", "Gabriel", "Helena", "Igor", "Juliana",
         "Kleber", "Larissa", "Marcos", "Natália", "Otávio", "Patrícia", "Rafael", "Sabrina", "Tiago", "Vanessa",
         "Wagner", "Yasmin", "Lucas", "Mariana", "Pedro", "Camila", "João", "Isabela", "Felipe", "Letícia",
         "Rodrigo", "Amanda", "Bruno", "Carolina", "Diego", "Elisa", "Fábio", "Giovana", "Henrique", "Ingrid"]
SOBRENOMES = ["Almeida", "Barbosa", "Cardoso", "Duarte", "Esteves", "Ferraz", "Gomes", "Holanda", "Ibrahim", "Jardim",
              "Klein", "Lacerda", "Macedo", "Nogueira", "Oliveira", "Pacheco", "Queiroz", "Ribeiro", "Siqueira",
              "Tavares", "Uchoa", "Vasconcelos", "Xavier", "Zanetti", "Andrade", "Bezerra", "Campos", "Dantas",
              "Evangelista", "Fontenele", "Guimarães", "Honorato", "Teixeira", "Moura", "Cavalcante", "Resende"]
HOMENAGEADOS = ["Aurora Exemplo", "Cecília Modelo", "Dom Fictício", "Eng. Demonstração", "Prof. Teste Silva", "Dr. Amostra Lima",
                "Padre Exemplar", "Maria Imaginária", "Jorge Hipotético", "Clara Ilustrativa", "Santos Simulado",
                "Novo Horizonte", "Esperança do Futuro", "Monte Verde", "Sol Nascente", "Rui Fictício Barros", "Zélia Amostral"]

def pessoa():
    return f"{R.choice(NOMES)} {R.choice(SOBRENOMES)} {R.choice(SOBRENOMES)}"

def email(nome):
    base = nome.lower().split()
    import unicodedata
    s = lambda t: unicodedata.normalize("NFD", t).encode("ascii", "ignore").decode()
    return f"{s(base[0])}.{s(base[-1])}@exemplo.test"   # .test é um domínio reservado: nunca existe de verdade

def fone():
    return f"(86) 90000-{R.randint(0, 9999):04d}"       # prefixo 90000 não é número real

def url(tipo):
    return f"https://exemplo.test/{tipo}/{R.randint(100000, 999999)}"

def processo():
    return f"00000.{R.randint(0, 999999):06d}/2026-{R.randint(0, 99):02d}"

def data(ini, fim):
    a, b = dt.date.fromisoformat(ini), dt.date.fromisoformat(fim)
    return (a + dt.timedelta(days=R.randint(0, (b - a).days))).isoformat()

# ---------------------------------------------------------------- escolas fictícias (base de tudo)
ESCOLAS_POR_GRE = 7
escolas = []
n_inep = 0
for gre, muns in GEO.items():
    num = int(gre[:2])
    for i in range(ESCOLAS_POR_GRE):
        n_inep += 1
        mun, lat, lng = muns[i % len(muns)] if num not in (4, 19, 20, 21) else muns[0]
        tipo = R.choice(["UE", "UE", "UE", "CETI", "CEJA", "CEEP"])
        escolas.append(dict(
            inep=f"9{n_inep:07d}",                      # começa com 9: fora da faixa dos códigos reais (22xxxxxx)
            nome=f"{tipo} {R.choice(HOMENAGEADOS)} {n_inep:02d}",
            gre=gre, gre_num=num, municipio=mun,
            lat=round(lat + R.uniform(-0.05, 0.05), 6), lng=round(lng + R.uniform(-0.05, 0.05), 6),
            diretor=pessoa(), tel=fone(),
        ))

def grecurto(e):  # "1ª"
    return f"{e['gre_num']}ª"

def salvar(nome, linhas):
    with open(os.path.join(AQUI, nome), "w", encoding="utf-8") as f:
        json.dump(linhas, f, ensure_ascii=False, indent=1)
    print(f"{nome}: {len(linhas)} registros")

# ---------------------------------------------------------------- kits-gres.json
kits = []
for i, e in enumerate(escolas):
    med = R.choice([0, 1, 1, 2, 2, 3])
    sala = 1 if R.random() < 0.12 else 0
    kits.append(dict(linha=i + 2, gre=e["gre"], municipio=e["municipio"].upper(), inep=e["inep"], nome=e["nome"],
                     lat=e["lat"], lng=e["lng"], mediacao=med, salaModelo=sala, tv=0,
                     diretor=e["diretor"], telefone=e["tel"], _oros=med, _sup=med))
salvar("kits-gres.json", kits)

# ---------------------------------------------------------------- cace.json
TERR = ["ENTRE RIOS", "COCAIS", "CHAPADA DAS MANGABEIRAS", "PLANÍCIE LITORÂNEA", "VALE DO CANINDÉ", "VALE DO RIO GUARIBAS"]
OBS = [None] * 6 + ["Falta inserir o calendário.", "Plano de ação anual não foi anexado.", "Conselho fora da vigência."]
cace = []
for e in escolas:
    adequado = R.random() < 0.88
    cace.append(dict(
        inep=e["inep"], territorio=R.choice(TERR), gre=grecurto(e), municipio=e["municipio"].upper(), entidade=e["nome"],
        assinatura=R.choice(["CONSTA"] * 7 + ["NÃO CONSTA"] * 2 + ["NÃO INFORMADO"]),
        tesoureiro=R.choice(["EXTERNO"] * 9 + ["INTERNO"]),
        ata=R.choice(["VIGENTE"] * 8 + ["FORA DA VIGÊNCIA"]),
        calendario=R.choice(["ATUALIZADO"] * 4 + ["DESATUALIZADO"]),
        estudantes=R.randint(60, 900), conselheiros=R.randint(7, 20),
        adequacao="ADEQUADO" if adequado else "INADEQUADO",
        vigenciaFim=data("2026-11-01", "2028-06-30"), observacao=R.choice(OBS)))
salvar("cace.json", cace)

# ---------------------------------------------------------------- gremios-estudantis.json
gremios = []
for e in escolas:
    if R.random() < 0.15:
        continue
    ativo = R.random() < 0.9
    posse = data("2025-03-01", "2026-06-30")
    gremios.append(dict(
        inep=e["inep"], escola=e["nome"], gre=e["gre"], municipio=e["municipio"].upper(),
        localizacao=R.choice(["URBANA"] * 9 + ["RURAL"]),
        oferta=R.choice(["MEDIO. EJA", "MEDIO PURO", "FUND. MEDIO", "FUND. MEDIO. EJA"]),
        estatutoUrl=url("estatuto"), ataUrl=url("ata"), dataPosse=posse,
        dataVigencia=(dt.date.fromisoformat(posse) + dt.timedelta(days=365)).isoformat(), vigenciaTexto=None,
        presidente=pessoa() if ativo else None, contato=fone() if ativo else None,
        status="ATIVO" if ativo else "EM_ATUALIZACAO",
        observacao=None if ativo else "Processo eleitoral em andamento (dado fictício)."))
salvar("gremios-estudantis.json", gremios)

# ---------------------------------------------------------------- gestores-escolar.json
gestores = []
for e in escolas:
    g = pessoa()
    em = R.random() < 0.94
    gestores.append(dict(
        inep=e["inep"], gre=e["gre"], municipio=e["municipio"].upper(), entidade=e["nome"], gestor=g,
        contato=fone(), endereco=f"Rua Exemplo, {R.randint(1, 999)}, Centro, {e['municipio']} - PI (endereço fictício)",
        email=email(g), segundoContato=None, segundoContatoTelefone=None,
        tempoGestao=R.choice([None, "2023", "2024", "2 anos", "6 meses", "desde 2025"]),
        situacao="EM ATIVIDADE" if em else "SEM SITUAÇÃO EDUCACIONAL SEDUC"))
salvar("gestores-escolar.json", gestores)

# ---------------------------------------------------------------- gestao-escolar.json (histórico 2023-2026)
gestao = []
chave = 0
for e in escolas:
    atual = {f: pessoa() for f in ("DIRETOR(A)", "COORDENADOR(A)", "SECRETARIO(A)")}
    for ano in (2023, 2024, 2025, 2026):
        for funcao in atual:
            if ano > 2023 and R.random() < (0.22 if funcao == "DIRETOR(A)" else 0.15):
                atual[funcao] = pessoa()          # troca de gestor naquele ano
            nome = atual[funcao]
            gestao.append(dict(
                chave=f"{ano}-{chave}", ano=ano, referencia=f"OUT{ano}", inep=e["inep"], gre=e["gre"],
                municipio=e["municipio"], escola=e["nome"], funcao=funcao, nome=nome,
                portaria=R.choice([None, None, None, "Tem portaria", "Aguardando emissão da Portaria"]),
                observacao=R.choice([None, None, None, "Portaria ativa", "Contrato: GOV.BR"]),
                contato=fone() if R.random() < 0.3 else None, email=email(nome) if R.random() < 0.3 else None))
            chave += 1
salvar("gestao-escolar.json", gestao)

# ---------------------------------------------------------------- uab-suprimento.json
polos = []
vistos = set()
for gre, muns in GEO.items():
    for m in muns[:2]:
        if m[0] not in vistos:
            vistos.add(m[0]); polos.append((int(gre[:2]), m[0]))
uab = []
for repasse in (1, 2, 3):
    for gre, polo in polos:
        consumo = R.choice([3000, 4000, 5000]); servico = R.choice([0, 500, 1000, 2000])
        abre = data("2026-01-10", "2026-08-30") if R.random() < 0.7 else None
        uab.append(dict(repasse=repasse, gre=gre, polo=polo, territorio=R.choice(TERR).title(), coordenador=pessoa(),
                        processo=processo(), dataAbertura=abre,
                        dataPagamento=data("2026-02-01", "2026-09-30") if abre and R.random() < 0.6 else None,
                        consumo=consumo, servico=servico, dataLimite=data("2026-06-01", "2026-12-30") if abre else None,
                        prestacaoContas=data("2026-03-01", "2026-11-30") if abre and R.random() < 0.5 else None))
salvar("uab-suprimento.json", uab)

# ---------------------------------------------------------------- calendario-pre-enem.json
TIPOS = ["ESTRADA", "PPL", "QUIZZ", "GAME", "ESQUENTA", "SIMULADO", "AULAO", "REVISAO", "POS_ENEM"]
cal = []
for _ in range(36):
    t = R.choice(TIPOS); e = R.choice(escolas); d = data("2026-09-01", "2026-12-15")
    cal.append(dict(data=d, dataFim=None, tipo=t, titulo=f"{t.title()} - {e['municipio']} (evento fictício)",
                    gres=[], municipio=e["municipio"].upper(), local=e["nome"], turno=R.choice(["MANHÃ", "TARDE", None])))
cal.append(dict(data="2026-11-08", dataFim="2026-11-15", tipo="PROVA_ENEM", titulo="Aplicação do exame (evento fictício)",
                gres=[], municipio=None, local=None, turno=None))
cal.sort(key=lambda x: x["data"])
salvar("calendario-pre-enem.json", cal)

# ---------------------------------------------------------------- pre-enem.json
def eq(n=3):
    return ", ".join(pessoa() for _ in range(n))
acoes = []
def add(tipo, data_, e, alunos, dados):
    acoes.append(dict(tipo=tipo, data=data_, gre=grecurto(e) if e else None, municipio=e["municipio"] if e else None,
                      alunosPresenciais=alunos, dados=dados))
for _ in range(2):
    d = data("2026-01-05", "2026-02-20")
    add("programa-pre-sisu", d, None, None, dict(data=d, local="Estúdio fictício", apresentadores=eq(2), entrevistados1Bloco=pessoa(),
        entrevistados2Bloco=eq(2), entrevistados3Bloco=eq(2), focoDaAcao="Retrospectiva e expectativas (texto fictício).",
        equipePreEnemApoio=eq(2), preenchidoPor=pessoa()))
for _ in range(10):
    e = R.choice(escolas); d = data("2026-03-01", "2026-06-30")
    add("visita-escolas", d, e, None, dict(data=d, horario="8h às 9h30", local=e["nome"], municipio=e["municipio"], gre=grecurto(e),
        focoDaAcao="Visita de mobilização (texto fictício).", equipePreEnemApoio=eq(2), preenchidoPor=pessoa()))
for _ in range(10):
    e = R.choice(escolas); d = data("2026-04-01", "2026-07-30")
    add("dialogo-enem", d, e, None, dict(data=d, tipoDeAcao=R.choice(["Formação", "Palestra"]), quantidadeDeProfessores=R.randint(15, 60),
        escola=e["nome"], local=e["nome"], municipio=e["municipio"], gre=grecurto(e), preenchidoPor=pessoa()))
for tipo, areaKey in (("pre-enem-ppl", "areasDeConhecimento"), ("pre-enceja-ppl", "areaDeConhecimento")):
    for _ in range(6):
        e = R.choice(escolas); d = data("2026-03-01", "2026-09-30"); a = R.randint(40, 150)
        add(tipo, d, e, a, dict(data=d, local=f"Unidade prisional fictícia {R.randint(1, 9)}", municipio=e["municipio"].upper(), gre=grecurto(e),
            alunosPresenciais=a, **{areaKey: R.choice(["Linguagens", "Matemática", "Ciências da Natureza", "Ciências Humanas"])},
            equipeDeProfessores=eq(3), equipeDeApoio=eq(2), preenchidoPor=pessoa()))
for _ in range(6):
    d1 = data("2026-08-01", "2026-09-10")
    add("quizz-enem", d1, None, None, dict(gresParticipantes="3ª x 5ª", dataDeGravacao=d1, dataDeExibicao=d1, greVencedora="5ª",
        pontuacao="12 x 10", alunosPresenciais="60", escolasParticipantes="6", preenchidoPor=pessoa()))
for _ in range(12):
    e = R.choice(escolas); d = data("2026-04-01", "2026-09-30"); a = R.randint(150, 900)
    add("pre-enem-na-estrada", d, e, a, dict(data=d, gre=grecurto(e), municipio=e["municipio"], local=f"{e['nome']} (local fictício)",
        alunosPresenciais=a, componenteCurricular=R.choice(["Matemática", "Redação", "Biologia", "História"]), equipeDeProfessores=eq(3),
        linkDoYoutube=url("video"), quantidadeDeVisualizacoes=R.randint(500, 9000), visualizacaoEmTempoReal=R.randint(100, 2000),
        quantasEscolasEstavamPresentes=R.randint(3, 25), quantasCidadesEstavamPresentes=str(R.randint(2, 15)), equipePresente=eq(4),
        ocorreuAtivacaoDeMarca="Não", diaria=R.randint(1, 3), valorPnae=round(R.uniform(500, 3000), 2), valorPactue=round(R.uniform(500, 3000), 2),
        preenchidoPor=pessoa()))
for _ in range(3):
    d = data("2026-04-01", "2026-08-30"); a = R.randint(300, 1500)
    add("pre-enem-seduc-game", d, None, a, dict(data=d, acao="Pré-Enem GAME (fictício)", local="Centro de eventos fictício", gresParticipantes="4ª; 19ª; 20ª e 21ª",
        alunosPresenciais=a, equipeDeApoio=eq(3), disciplinas="Todas", equipeDeProfessores=eq(4), linkDaTransmissao=url("video"),
        visualizacaoEmTempoReal=R.randint(200, 3000), quantidadeDeVisualizacoes=R.randint(1000, 15000), preenchidoPor=pessoa()))
for _ in range(14):
    e = R.choice(escolas); d = data("2026-03-01", "2026-10-30"); a = R.randint(40, 250)
    add("esquenta-enem", d, e, a, dict(data=d, tipoDeAcao=R.choice(["Escolar", "Regional"]), alunosPresenciais=a, local=e["nome"],
        municipio=e["municipio"], gre=grecurto(e), disciplinas=R.choice(["Redação", "Matemática", "Linguagens"]), professor=pessoa(),
        preenchidoPor=pessoa(), diaria=R.randint(0, 2)))
salvar("pre-enem.json", acoes)

# ---------------------------------------------------------------- laboratorio-redacao.json
def nota_comp():
    return R.choice([40, 80, 80, 120, 120, 120, 160, 160, 200])
alunos = []
for _ in range(90):
    e = R.choice(escolas); alunos.append((pessoa(), e))
professores = [pessoa() for _ in range(14)]
redacoes = []
for aluno, e in alunos:
    for _ in range(R.randint(1, 4)):
        corr = "PROFESSOR" if R.random() < 0.55 else "IA"
        cs = [nota_comp() for _ in range(5)]
        nota = sum(cs)
        if corr == "PROFESSOR":
            n_ia = max(0, min(1000, nota + R.choice([-160, -80, 0, 40, 80, 160]))); n_prof = nota; final = (n_prof + n_ia) // 2
        else:
            n_prof = 0; n_ia = nota; final = n_ia // 2     # só IA: a nota final é a nota da IA dividida por 2 (regra do sistema)
        linha = dict(aluno=aluno, envio=data("2026-06-01", "2026-09-30"), correcao=corr,
                     corretor=R.choice(professores) if corr == "PROFESSOR" else None,
                     escolaMatricula=e["nome"], gre=e["gre_num"], escolaSede=e["nome"], municipio=e["municipio"],
                     notaProfessor=n_prof, notaIa=n_ia, notaFinal=final)
        for i, c in enumerate(cs, 1):
            linha[f"c{i}Nota"] = c
        for i, c in enumerate(cs, 1):
            opcoes = RUB[str(i)]
            linha[f"c{i}Explicacao"] = opcoes[min(len(opcoes) - 1, int((200 - c) / 200 * len(opcoes)))] if opcoes else None
        redacoes.append(linha)
salvar("laboratorio-redacao.json", redacoes)
print("\n" + FICTICIO + ": nenhum desses registros é real.")
