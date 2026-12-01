-- MySQL >= 8.0.16. Executar em banco NOVO; parar no primeiro erro.
SET NAMES utf8mb4;
CREATE DATABASE livraria CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE livraria;

CREATE TABLE Autor (
    id_autor VARCHAR(50) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    data_nascimento VARCHAR(50),
    data_falecimento VARCHAR(50),
    CONSTRAINT pk_autor PRIMARY KEY (id_autor)
) ENGINE=InnoDB;

CREATE TABLE Livro (
    id_livro VARCHAR(50) NOT NULL,
    titulo VARCHAR(500) NOT NULL,
    descricao TEXT,
    data_primeira_publicacao VARCHAR(50),
    qtd_avaliacoes INT DEFAULT 0,
    avaliacao_media DECIMAL(3,2),
    CONSTRAINT pk_livro PRIMARY KEY (id_livro)
) ENGINE=InnoDB;

CREATE TABLE Edicao (
    isbn VARCHAR(20) NOT NULL,
    id_livro VARCHAR(50) NOT NULL,
    data_publicacao VARCHAR(50),
    qtd_paginas INT,
    idioma VARCHAR(50),
    capa VARCHAR(500),
    CONSTRAINT pk_edicao PRIMARY KEY (isbn),
    CONSTRAINT fk_edicao_livro FOREIGN KEY (id_livro)
        REFERENCES Livro (id_livro)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Edicao_Editora (
    isbn VARCHAR(20) NOT NULL,
    editora VARCHAR(255) NOT NULL,
    CONSTRAINT pk_edicao_editora PRIMARY KEY (isbn, editora),
    CONSTRAINT fk_editora_edicao FOREIGN KEY (isbn)
        REFERENCES Edicao (isbn)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Assunto (
    id_assunto VARCHAR(100) NOT NULL,
    nome VARCHAR(255) NOT NULL,
    CONSTRAINT pk_assunto PRIMARY KEY (id_assunto)
) ENGINE=InnoDB;

CREATE TABLE Escreve (
    id_autor VARCHAR(50) NOT NULL,
    id_livro VARCHAR(50) NOT NULL,
    CONSTRAINT pk_escreve PRIMARY KEY (id_autor, id_livro),
    CONSTRAINT fk_escreve_autor FOREIGN KEY (id_autor)
        REFERENCES Autor (id_autor)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_escreve_livro FOREIGN KEY (id_livro)
        REFERENCES Livro (id_livro)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE Livro_Assunto (
    id_livro VARCHAR(50) NOT NULL,
    id_assunto VARCHAR(100) NOT NULL,
    CONSTRAINT pk_livro_assunto PRIMARY KEY (id_livro, id_assunto),
    CONSTRAINT fk_livroassunto_livro FOREIGN KEY (id_livro)
        REFERENCES Livro (id_livro)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_livroassunto_assunto FOREIGN KEY (id_assunto)
        REFERENCES Assunto (id_assunto)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Modelo fisico complementar. A lista e uma publicacao de uma categoria em uma data.
CREATE TABLE Lista_Bestseller (
    nome_lista VARCHAR(100) NOT NULL,
    data_publicacao DATE NOT NULL,
    data_vendas DATE,
    CONSTRAINT pk_lista PRIMARY KEY (nome_lista, data_publicacao)
) ENGINE=InnoDB;

CREATE TABLE Livro_Lista (
    nome_lista VARCHAR(100) NOT NULL,
    data_publicacao DATE NOT NULL,
    id_livro VARCHAR(50) NOT NULL,
    posicao INT NOT NULL,
    CONSTRAINT pk_livro_lista PRIMARY KEY (nome_lista, data_publicacao, id_livro),
    CONSTRAINT uq_lista_posicao UNIQUE (nome_lista, data_publicacao, posicao),
    CONSTRAINT ck_posicao CHECK (posicao > 0),
    CONSTRAINT fk_ll_lista FOREIGN KEY (nome_lista, data_publicacao)
        REFERENCES Lista_Bestseller (nome_lista, data_publicacao)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_ll_livro FOREIGN KEY (id_livro) REFERENCES Livro (id_livro)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;
