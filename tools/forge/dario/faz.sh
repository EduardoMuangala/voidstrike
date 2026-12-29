# faz.sh <tag> [tex]
cd /tmp/claude-0/s/697000086498/scratchpad/dario; ../venv/bin/python -W ignore boneco.py $1.glb ${2:-1536} > $1.log 2>&1 && node estudio.mjs $1.glb $1 >> $1.log 2>&1 && ../venv/bin/python junta.py $1.jpg _$1_{corpo,costas,peito,cara,calcas,lado,frente,perfil}.png; echo FIM >> $1.log
