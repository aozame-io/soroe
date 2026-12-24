//! Things that are joined pull each other, and all push each other away, until they are at rest: groups show by
//! themselves.

use crate::crowd::Crowd;
use crate::input::Joined;

/// How often all are moved.
const ROUNDS: u32 = 120;

/// Moves the places of what is joined.
pub fn settle(joined: &mut Joined, crowd: &mut Crowd) {
    let Joined {
        rest,
        places,
        edges,
    } = joined;
    let mut moves = vec![[0.0; 2]; places.len()];
    for round in 0..ROUNDS {
        crowd.read(places);
        for (by, place) in moves.iter_mut().zip(&*places) {
            *by = crowd.push(*place, *rest);
        }
        for &[a, b] in &*edges {
            let (dx, dy) = (places[a].x - places[b].x, places[a].y - places[b].y);
            let pull = dx.hypot(dy) / *rest;
            moves[a][0] -= dx * pull;
            moves[a][1] -= dy * pull;
            moves[b][0] += dx * pull;
            moves[b][1] += dy * pull;
        }
        // Less and less, so that it comes to an end
        let most = *rest * (1.0 - f64::from(round) / f64::from(ROUNDS)) / 2.0;
        for (by, place) in moves.iter().zip(&mut *places) {
            let long = by[0].hypot(by[1]);
            let part = if long > most { most / long } else { 1.0 };
            place.x += by[0] * part;
            place.y += by[1] * part;
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::input::Point;

    #[test]
    fn two_that_are_joined_come_to_rest_beside_each_other() {
        let mut joined = Joined {
            rest: 100.0,
            places: vec![Point { x: 0.0, y: 0.0 }, Point { x: 900.0, y: 10.0 }],
            edges: vec![[0, 1]],
        };
        settle(&mut joined, &mut Crowd::default());
        let [a, b] = joined.places[..] else {
            unreachable!()
        };
        assert!(((a.x - b.x).hypot(a.y - b.y) - 100.0).abs() < 5.0);
    }
}
