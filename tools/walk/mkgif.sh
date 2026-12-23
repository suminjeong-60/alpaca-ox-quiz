ffmpeg -y -loglevel error -framerate $3 -i $1%03d.png -vf "split[a][b];[a]palettegen=max_colors=${4:-160}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4" -loop 0 $2
