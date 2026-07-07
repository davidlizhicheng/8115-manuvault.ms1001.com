FROM texlive/texlive:latest

WORKDIR /work

RUN tlmgr option repository https://mirror.ctan.org/systems/texlive/tlnet || true

ENTRYPOINT ["latexmk"]

