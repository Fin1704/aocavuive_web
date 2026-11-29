import type { CSSProperties } from 'react'
import './ocean.css'

export default function AuthOcean() {
	return (
		<div className='auth-ocean' aria-hidden='true'>
			<div className='auth-ocean__reef' />
			<div className='auth-ocean__shade' />
			{[0, 1, 2, 3, 4, 5].map((fish) => (
				<div key={fish} className={`auth-ocean__fish auth-ocean__fish--${fish}`}>
					<svg viewBox='0 0 120 64' fill='none'>
						<path d='M83 32 114 10Q108 32 114 54L83 32Z' fill='currentColor' />
						<path d='M40 14 62 2 72 20M40 50 64 62 73 45' fill='currentColor' opacity='.65' />
						<ellipse cx='50' cy='32' rx='40' ry='23' fill='currentColor' />
						<path d='M55 20Q40 32 55 44' stroke='white' strokeOpacity='.35' strokeWidth='5' />
						<circle cx='27' cy='27' r='5' fill='#062b45' />
						<circle cx='26' cy='25' r='1.5' fill='white' />
					</svg>
				</div>
			))}
			{Array.from({ length: 16 }, (_, i) => (
				<span
					key={i}
					className='auth-ocean__bubble'
					style={{
						left: `${3 + ((i * 19) % 94)}%`,
						'--size': `${8 + ((i * 7) % 23)}px`,
						'--duration': `${14 + (i % 7) * 2}s`,
						'--delay': `${-i * 3}s`,
					} as CSSProperties}
				/>
			))}
		</div>
	)
}
