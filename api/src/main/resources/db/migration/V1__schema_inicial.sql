CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE usuario (
    id              BIGSERIAL PRIMARY KEY,
    nome_exibicao   VARCHAR(60)  NOT NULL,
    email           VARCHAR(160) NOT NULL UNIQUE,
    senha_hash      VARCHAR(100) NOT NULL,
    papel           VARCHAR(20)  NOT NULL DEFAULT 'USUARIO' CHECK (papel IN ('USUARIO', 'MODERADOR')),
    termos_aceitos_em TIMESTAMPTZ NOT NULL,
    criado_em       TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE mercado (
    id              BIGSERIAL PRIMARY KEY,
    nome            VARCHAR(200) NOT NULL,
    marca           VARCHAR(120),
    tipo            VARCHAR(20)  NOT NULL DEFAULT 'SUPERMERCADO' CHECK (tipo IN ('SUPERMERCADO', 'MINIMERCADO', 'ATACAREJO')),
    endereco        VARCHAR(300),
    bairro          VARCHAR(120),
    cidade          VARCHAR(120),
    uf              VARCHAR(2),
    cep             VARCHAR(9),
    latitude        DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude       DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    localizacao     GEOGRAPHY(POINT, 4326) GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(longitude, latitude), 4326)::geography) STORED,
    cnpj            VARCHAR(14)  UNIQUE,
    osm_id          VARCHAR(40)  UNIQUE,
    google_place_id VARCHAR(300) UNIQUE,
    status          VARCHAR(20)  NOT NULL DEFAULT 'ATIVO' CHECK (status IN ('ATIVO', 'FECHADO', 'PENDENTE')),
    criado_em       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    atualizado_em   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_mercado_localizacao ON mercado USING GIST (localizacao);
CREATE INDEX idx_mercado_cidade_uf ON mercado (uf, cidade);

CREATE TABLE avaliacao (
    id                BIGSERIAL PRIMARY KEY,
    usuario_id        BIGINT NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    mercado_id        BIGINT NOT NULL REFERENCES mercado (id) ON DELETE CASCADE,
    nota_atendimento  NUMERIC(2, 1) NOT NULL CHECK (nota_atendimento BETWEEN 0.5 AND 5 AND nota_atendimento * 2 = TRUNC(nota_atendimento * 2)),
    nota_limpeza      NUMERIC(2, 1) NOT NULL CHECK (nota_limpeza BETWEEN 0.5 AND 5 AND nota_limpeza * 2 = TRUNC(nota_limpeza * 2)),
    nota_qualidade    NUMERIC(2, 1) NOT NULL CHECK (nota_qualidade BETWEEN 0.5 AND 5 AND nota_qualidade * 2 = TRUNC(nota_qualidade * 2)),
    nota_media        NUMERIC(2, 1) NOT NULL,
    resenha           VARCHAR(1000),
    data_visita       DATE NOT NULL,
    oculta            BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em         TIMESTAMPTZ NOT NULL DEFAULT now(),
    atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_avaliacao_mercado ON avaliacao (mercado_id, criado_em DESC);
CREATE INDEX idx_avaliacao_usuario ON avaliacao (usuario_id, criado_em DESC);

CREATE TABLE mercado_estatistica (
    mercado_id         BIGINT PRIMARY KEY REFERENCES mercado (id) ON DELETE CASCADE,
    qtd_avaliacoes     INTEGER NOT NULL DEFAULT 0,
    soma_notas         NUMERIC(12, 1) NOT NULL DEFAULT 0,
    media_geral        NUMERIC(3, 2),
    media_atendimento  NUMERIC(3, 2),
    media_limpeza      NUMERIC(3, 2),
    media_qualidade    NUMERIC(3, 2),
    atualizado_em      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE denuncia (
    id            BIGSERIAL PRIMARY KEY,
    avaliacao_id  BIGINT NOT NULL REFERENCES avaliacao (id) ON DELETE CASCADE,
    usuario_id    BIGINT NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    motivo        VARCHAR(30) NOT NULL CHECK (motivo IN ('OFENSA', 'INFORMACAO_FALSA', 'SPAM', 'DADOS_PESSOAIS', 'OUTRO')),
    detalhe       VARCHAR(500),
    status        VARCHAR(20) NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'PROCEDENTE', 'IMPROCEDENTE')),
    decidido_por  BIGINT REFERENCES usuario (id),
    decidido_em   TIMESTAMPTZ,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (avaliacao_id, usuario_id)
);

CREATE INDEX idx_denuncia_status ON denuncia (status, criado_em);
