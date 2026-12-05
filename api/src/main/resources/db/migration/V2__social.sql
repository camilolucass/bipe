ALTER TABLE usuario
    ADD COLUMN bio    VARCHAR(300),
    ADD COLUMN cidade VARCHAR(120),
    ADD COLUMN uf     VARCHAR(2);

ALTER TABLE avaliacao
    ADD COLUMN revisita BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE avaliacao_tag (
    avaliacao_id BIGINT      NOT NULL REFERENCES avaliacao (id) ON DELETE CASCADE,
    tag          VARCHAR(40) NOT NULL,
    PRIMARY KEY (avaliacao_id, tag)
);

CREATE INDEX idx_avaliacao_tag_tag ON avaliacao_tag (tag);

CREATE TABLE mercado_interacao (
    usuario_id        BIGINT      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    mercado_id        BIGINT      NOT NULL REFERENCES mercado (id) ON DELETE CASCADE,
    visitado          BOOLEAN     NOT NULL DEFAULT FALSE,
    curtido           BOOLEAN     NOT NULL DEFAULT FALSE,
    quero_conhecer    BOOLEAN     NOT NULL DEFAULT FALSE,
    visitado_em       TIMESTAMPTZ,
    curtido_em        TIMESTAMPTZ,
    quero_conhecer_em TIMESTAMPTZ,
    atualizado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, mercado_id)
);

CREATE INDEX idx_interacao_mercado ON mercado_interacao (mercado_id);

CREATE INDEX idx_interacao_usuario ON mercado_interacao (usuario_id, atualizado_em DESC);

INSERT INTO mercado_interacao (usuario_id, mercado_id, visitado, visitado_em)
SELECT usuario_id, mercado_id, TRUE, MIN(criado_em) FROM avaliacao
GROUP BY usuario_id, mercado_id
ON CONFLICT DO NOTHING;

CREATE TABLE avaliacao_curtida (
    usuario_id   BIGINT      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    avaliacao_id BIGINT      NOT NULL REFERENCES avaliacao (id) ON DELETE CASCADE,
    criado_em    TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, avaliacao_id)
);

CREATE INDEX idx_avaliacao_curtida_avaliacao ON avaliacao_curtida (avaliacao_id);

CREATE TABLE seguidor (
    seguidor_id BIGINT      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    seguido_id  BIGINT      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (seguidor_id, seguido_id),
    CHECK (seguidor_id <> seguido_id)
);

CREATE INDEX idx_seguidor_seguido ON seguidor (seguido_id);

CREATE TABLE favorito (
    usuario_id BIGINT   NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    posicao    SMALLINT NOT NULL CHECK (posicao BETWEEN 1 AND 4),
    mercado_id BIGINT   NOT NULL REFERENCES mercado (id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, posicao),
    UNIQUE (usuario_id, mercado_id)
);

CREATE TABLE lista (
    id            BIGSERIAL PRIMARY KEY,
    usuario_id    BIGINT        NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    titulo        VARCHAR(120)  NOT NULL,
    descricao     VARCHAR(1000),
    ranqueada     BOOLEAN       NOT NULL DEFAULT FALSE,
    publica       BOOLEAN       NOT NULL DEFAULT TRUE,
    criado_em     TIMESTAMPTZ   NOT NULL DEFAULT now(),
    atualizado_em TIMESTAMPTZ   NOT NULL DEFAULT now()
);

CREATE INDEX idx_lista_usuario ON lista (usuario_id, atualizado_em DESC);

CREATE TABLE lista_item (
    lista_id   BIGINT       NOT NULL REFERENCES lista (id) ON DELETE CASCADE,
    mercado_id BIGINT       NOT NULL REFERENCES mercado (id) ON DELETE CASCADE,
    posicao    INTEGER      NOT NULL,
    observacao VARCHAR(300),
    PRIMARY KEY (lista_id, mercado_id)
);

CREATE INDEX idx_lista_item_mercado ON lista_item (mercado_id);

CREATE TABLE lista_curtida (
    usuario_id BIGINT      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    lista_id   BIGINT      NOT NULL REFERENCES lista (id) ON DELETE CASCADE,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, lista_id)
);

CREATE INDEX idx_lista_curtida_lista ON lista_curtida (lista_id);

CREATE TABLE comentario (
    id           BIGSERIAL PRIMARY KEY,
    usuario_id   BIGINT        NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    avaliacao_id BIGINT        REFERENCES avaliacao (id) ON DELETE CASCADE,
    lista_id     BIGINT        REFERENCES lista (id) ON DELETE CASCADE,
    texto        VARCHAR(1000) NOT NULL,
    oculto       BOOLEAN       NOT NULL DEFAULT FALSE,
    criado_em    TIMESTAMPTZ   NOT NULL DEFAULT now(),
    CHECK ((avaliacao_id IS NULL) <> (lista_id IS NULL))
);

CREATE INDEX idx_comentario_avaliacao ON comentario (avaliacao_id, criado_em);
CREATE INDEX idx_comentario_lista ON comentario (lista_id, criado_em);
