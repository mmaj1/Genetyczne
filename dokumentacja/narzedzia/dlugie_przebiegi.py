"""Dłuższe przebiegi ACO na większych mapach do dokumentacji.

Na małych mapach z aplikacji kolonia znajduje optimum po 1–2 iteracjach, więc
wykres najlepszej trasy to jeden skok i płaska linia. Tutaj kolonia pracuje
dłużej na 100 i 50 punktach, a obok najlepszej dotąd trasy zapisujemy wynik
każdej iteracji (najlepszy, średni, najgorszy), żeby było widać, że mrówki
dalej szukają, choć rekord się nie zmienia.

Uruchomienie (z katalogu projektu):  python dokumentacja/narzedzia/dlugie_przebiegi.py
Wynik: PNG i JSON w dokumentacja/aktualna/materialy/.
"""
from pathlib import Path
import json
import math
import sys

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT))

import algorytmy as alg  # noqa: E402
from mrowisko.raporty import _pl  # noqa: E402

OUT = ROOT / 'dokumentacja' / 'aktualna' / 'materialy'
PARAMS = dict(n_ants=20, alpha=1.0, beta=3.0, rho=0.3, q=1.0, elite=1.0)
GOLD, BLUE, GREEN, RED, INK = '#b77d1b', '#3974c4', '#208e79', '#cc4f55', '#354759'


def _points(n_food, seed):
    # Mapa jak w porownanie.py: mrowisko i punkty pożywienia w kwadracie 100 × 100.
    return np.random.default_rng(seed).random((n_food + 1, 2)) * 100


def _step(colony):
    """Jedna iteracja i statystyki tras wszystkich mrówek z tej iteracji."""
    colony.iterate()
    lengths = [alg.tour_length(t, colony.dist) for t in colony.last_tours]
    stats = dict(iteration=colony.iteration,
                 best_so_far=colony.best_length if math.isfinite(colony.best_length) else None,
                 iter_best=min(lengths) if lengths else None,
                 iter_mean=float(np.mean(lengths)) if lengths else None,
                 iter_worst=max(lengths) if lengths else None,
                 complete=len(lengths))
    return stats


def run_convergence(n_food=100, iterations=400, map_seed=100, aco_seed=7):
    pts = _points(n_food, map_seed)
    dist = alg.distance_matrix(pts)
    nn = alg.nearest_neighbor(dist)
    opt2 = alg.two_opt(dist)
    colony = alg.AntColony(dist, seed=aco_seed, **PARAMS)
    history = [_step(colony) for _ in range(iterations)]
    return dict(kind='convergence', n_food=n_food, map_seed=map_seed, aco_seed=aco_seed,
                params=PARAMS, iterations=iterations, points=pts.tolist(), history=history,
                best_tour=[int(v) for v in colony.best_tour], best_length=colony.best_length,
                nn_length=alg.tour_length(nn, dist), two_opt_length=alg.tour_length(opt2, dist))


def run_closure(n_food=50, warmup=200, after=200, map_seed=50, aco_seed=11):
    pts = _points(n_food, map_seed)
    dist = alg.distance_matrix(pts)
    colony = alg.AntColony(dist, seed=aco_seed, **PARAMS)
    history = [_step(colony) for _ in range(warmup)]
    old_tour, old_length = [int(v) for v in colony.best_tour], colony.best_length
    # Zamykamy najdłuższy odcinek najlepszej trasy: kolonia z niego korzysta, a na mapie dobrze go widać.
    edge = max(alg.tour_edges(old_tour), key=lambda e: dist[e[0], e[1]])
    edge = (int(edge[0]), int(edge[1]))
    blocked_dist = alg.distance_matrix(pts, {edge})
    colony.set_distances(blocked_dist)  # feromon zostaje, stara trasa traci ważność
    history += [_step(colony) for _ in range(after)]
    first = next(h for h in history[warmup:] if h['best_so_far'] is not None)
    nn = alg.nearest_neighbor(blocked_dist)
    opt2 = alg.two_opt(blocked_dist)
    return dict(kind='closure_long', n_food=n_food, map_seed=map_seed, aco_seed=aco_seed,
                params=PARAMS, warmup=warmup, after=after, points=pts.tolist(), edge=list(edge),
                history=history, old_tour=old_tour, old_length=old_length,
                first_detour_iteration=first['iteration'], first_detour_length=first['best_so_far'],
                tour=[int(v) for v in colony.best_tour], length=colony.best_length,
                nn_length=alg.tour_length(nn, blocked_dist) if nn is not None else None,
                two_opt_length=alg.tour_length(opt2, blocked_dist) if opt2 is not None else None)


def _series(ax, history, start=0):
    rows = [h for h in history if h['iter_mean'] is not None]
    x = [h['iteration'] for h in rows]
    ax.fill_between(x, [h['iter_best'] for h in rows], [h['iter_worst'] for h in rows],
                    color=GOLD, alpha=.13, lw=0, label='Rozrzut tras mrówek w iteracji')
    ax.plot(x, [h['iter_mean'] for h in rows], color=GOLD, lw=1, alpha=.75, label='Średnia mrówek w iteracji')
    ax.plot(x, [h['iter_best'] for h in rows], color=GOLD, lw=.8, ls=':', label='Najlepsza mrówka w iteracji')
    best = [(h['iteration'], h['best_so_far']) for h in history if h['best_so_far'] is not None]
    ax.plot(*zip(*best), color=INK, lw=2.2, label='Najlepsza trasa dotąd', drawstyle='steps-post')


def _zoom(ax, history, refs):
    """Przybliża oś Y do zakresu, w którym kolonia pracuje; pierwsze iteracje mogą wypaść ponad skalę."""
    rows = [h for h in history if h['iter_mean'] is not None]
    best = [h['best_so_far'] for h in history if h['best_so_far'] is not None]
    refs = [r for r in refs if r is not None]
    worst = np.quantile([h['iter_worst'] for h in rows[3:]], .9)
    low = min(best + refs) * .97
    high = max([worst, *refs, max(h['iter_mean'] for h in rows[3:])]) * 1.04
    ax.set_ylim(low, high)
    start = history[0]['best_so_far']
    if start is not None and start > high:
        ax.annotate(f'start: {_pl(start)} (poza skalą)', xy=(1, high), xytext=(12, high - (high - low) * .1),
                    fontsize=8.5, color='#4b5c6a', arrowprops=dict(arrowstyle='->', color='#4b5c6a'))


def _tour_on_map(ax, pts, tour, **kw):
    path = [pts[j] for j in [*tour, tour[0]]]
    ax.plot([p[0] for p in path], [p[1] for p in path], **kw)


def _map(ax, pts, title):
    ax.scatter([p[0] for p in pts[1:]], [p[1] for p in pts[1:]], s=12, c=INK, zorder=3)
    ax.scatter([pts[0][0]], [pts[0][1]], s=60, marker='s', c=GOLD, edgecolors=INK, zorder=4, label='Mrowisko (0)')
    ax.set_aspect('equal', adjustable='datalim')
    ax.invert_yaxis()
    ax.set_xticks([]); ax.set_yticks([])
    ax.set_title(title)


def _stats(ax, title, lines):
    ax.axis('off')
    ax.set_title(title, loc='left')
    for i, line in enumerate(lines):
        ax.text(0, .9 - i * .135, line, transform=ax.transAxes, fontsize=10)


def _figure():
    import matplotlib
    from matplotlib.figure import Figure
    from matplotlib.backends.backend_agg import FigureCanvasAgg
    matplotlib.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 11,
                                'axes.formatter.use_locale': False})
    fig = Figure(figsize=(12, 7.6), facecolor='white')
    FigureCanvasAgg(fig)
    grid = fig.add_gridspec(2, 2, height_ratios=(1.35, 1), width_ratios=(1, 1))
    return fig, fig.add_subplot(grid[0, :]), fig.add_subplot(grid[1, 0]), fig.add_subplot(grid[1, 1])


def _comma_ticks(ax):
    from matplotlib.ticker import FuncFormatter
    ax.yaxis.set_major_formatter(FuncFormatter(lambda v, _: f'{v:.0f}'))


def plot_convergence(data, path):
    fig, ax, stats_ax, map_ax = _figure()
    _series(ax, data['history'])
    ax.axhline(data['nn_length'], color=BLUE, ls='--', lw=1.2, label='Najbliższy sąsiad')
    ax.axhline(data['two_opt_length'], color=GREEN, ls='--', lw=1.2, label='2-opt')
    ax.set(xlabel='Iteracja ACO', ylabel='Długość trasy [jednostki planszy]',
           title='Najlepsza trasa dotąd i trasy mrówek w każdej iteracji')
    ax.set_xlim(0, data['iterations'] + 1)
    _zoom(ax, data['history'], [data['nn_length'], data['two_opt_length']])
    ax.grid(alpha=.2); _comma_ticks(ax)
    ax.legend(fontsize=8.5, loc='upper right', ncol=2)
    h = data['history']
    found = next(x['iteration'] for x in h if x['best_so_far'] == data['best_length'])
    _stats(stats_ax, 'Wynik przebiegu', [
        f"Mapa: {data['n_food']} punktów pożywienia, {data['iterations']} iteracji, 20 mrówek",
        f"Po 1. iteracji: {_pl(h[0]['best_so_far'])}",
        f"Po 50. iteracji: {_pl(h[49]['best_so_far'])}",
        f"Najlepsza trasa ACO: {_pl(data['best_length'])} (od iteracji {found})",
        f"Najbliższy sąsiad: {_pl(data['nn_length'])}   2-opt: {_pl(data['two_opt_length'])}",
        f"Średnia mrówek w ostatniej iteracji: {_pl(h[-1]['iter_mean'])}"])
    pts = data['points']
    _tour_on_map(map_ax, pts, data['best_tour'], color=GOLD, lw=1.6, label='Najlepsza trasa ACO')
    _map(map_ax, pts, 'Mapa i najlepsza trasa ACO')
    map_ax.legend(fontsize=8, loc='lower right')
    fig.suptitle(f"Dłuższy przebieg kolonii • {data['n_food']} punktów pożywienia", fontsize=16)
    fig.text(.5, .018, 'Gruba linia nie rośnie: to rekord. Cienkie linie i pasmo pokazują trasy budowane w danej iteracji.',
             ha='center', fontsize=9, color='#4b5c6a')
    fig.tight_layout(rect=(0, .045, 1, .94))
    fig.savefig(path, dpi=140)


def plot_closure(data, path):
    fig, ax, stats_ax, map_ax = _figure()
    _series(ax, data['history'])
    closed = data['warmup']
    ax.axvline(closed, color=RED, ls='--', label='Zamknięcie drogi')
    if data['two_opt_length'] is not None:
        ax.plot([closed, closed + data['after']], [data['two_opt_length']] * 2, color=GREEN, ls='--', lw=1.2,
                label='2-opt po zamknięciu')
    ax.set(xlabel='Iteracja kolonii', ylabel='Długość trasy [jednostki planszy]',
           title='Reakcja kolonii na zamknięcie drogi w dłuższym przebiegu')
    ax.set_xlim(0, closed + data['after'] + 1)
    _zoom(ax, data['history'], [data['two_opt_length']])
    ax.grid(alpha=.2); _comma_ticks(ax)
    ax.legend(fontsize=8.5, loc='upper right', ncol=2)
    h = data['history']
    end_before = h[closed - 1]['iter_mean']
    _stats(stats_ax, 'Wynik eksperymentu', [
        f"Mapa: {data['n_food']} punktów, {closed} iteracji przed i {data['after']} po zamknięciu",
        f"Zamknięty odcinek: {data['edge'][0]}–{data['edge'][1]} (z najlepszej trasy)",
        f"Najlepsza trasa przed blokadą: {_pl(data['old_length'])}",
        f"Pierwsze obejście: iteracja {data['first_detour_iteration']}, długość {_pl(data['first_detour_length'])}",
        f"Najlepsza trasa na końcu: {_pl(data['length'])}   2-opt: {_pl(data['two_opt_length'])}",
        f"Średnia mrówek: {_pl(end_before)} przed, {_pl(h[-1]['iter_mean'])} na końcu"])
    pts = data['points']
    _tour_on_map(map_ax, pts, data['old_tour'], color=RED, ls='--', lw=1.1, alpha=.8, label='Stara trasa')
    _tour_on_map(map_ax, pts, data['tour'], color=GREEN, lw=1.5, alpha=.9, label='Nowa trasa')
    a, b = [pts[j] for j in data['edge']]
    map_ax.plot([a[0], b[0]], [a[1], b[1]], color=RED, lw=3.5)
    map_ax.scatter([(a[0] + b[0]) / 2], [(a[1] + b[1]) / 2], marker='x', c=RED, s=80, zorder=5)
    _map(map_ax, pts, 'Ta sama mapa przed i po zamknięciu')
    map_ax.legend(fontsize=8, loc='lower right')
    fig.suptitle(f"Dłuższa blokada • {data['n_food']} punktów pożywienia", fontsize=16)
    fig.text(.5, .018, 'Feromon zachowano. Stara trasa po zamknięciu jest niedopuszczalna, więc rekord liczony jest od nowa.',
             ha='center', fontsize=9, color='#4b5c6a')
    fig.tight_layout(rect=(0, .045, 1, .94))
    fig.savefig(path, dpi=140)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, data, plot in (('dlugi_przebieg', run_convergence(), plot_convergence),
                             ('dluga_blokada', run_closure(), plot_closure)):
        (OUT / f'{name}.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
        plot(data, OUT / f'{name}.png')
        print(OUT / f'{name}.png')


if __name__ == '__main__':
    main()
