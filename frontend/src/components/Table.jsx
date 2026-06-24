import { Link } from 'react-router-dom';

export default function Table({ table}) {
 

  return (
    <Link to={`/table/${table._id}`} className="table">
     
    
    </Link>
  );
}
